import { newId } from '@syncday/core';
import { eq } from 'drizzle-orm';
import { SignJWT } from 'jose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hashPassword, needsRehash, verifyPassword } from '../auth/password';
import { claimRefreshToken, issueSession, revokeRefreshToken } from '../auth/sessions';
import { signAccessToken, verifyAccessToken } from '../auth/tokens';
import { createDb } from '../db/client';
import { emailTokens, sessions, users } from '../db/schema';
import app from '../index';
import { resendSender } from '../lib/email';
import { issueEmailToken } from '../lib/emailTokens';
import { allow } from '../lib/rateLimit';

const DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:55432/dayo_test';

const env = { DATABASE_URL, JWT_SECRET: 'test-secret', APPLE_CLIENT_ID: 'com.josh.Syncday' };

const db = createDb(DATABASE_URL);

async function makeUser() {
  const id = newId();
  await db.insert(users).values({ id, email: `${id}@example.com` });
  return id;
}

beforeEach(async () => {
  await db.delete(emailTokens);
  await db.delete(sessions);
  await db.delete(users);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('universal links', () => {
  it('names the app that may open them', async () => {
    const response = await app.request('/.well-known/apple-app-site-association', {}, env);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      applinks: { details: [{ appIDs: ['N55SYW5XMC.com.josh.Syncday'], components: [{ '/': '/l/*' }] }] },
    });
  });

  it('shows a page that cannot be framed when the app is not there', async () => {
    const response = await app.request('/l/reset', {}, env);
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'");
    expect((await app.request('/l/anything', {}, env)).status).toBe(404);
  });
});

describe('requests', () => {
  it('refuses a body far larger than any real one', async () => {
    const response = await app.request(
      '/v1/auth/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': String(200_000) },
        body: JSON.stringify({ email: 'a@example.com', password: 'x'.repeat(200_000) }),
      },
      env,
    );
    expect(response.status).toBe(413);
  });

  it('tells every cache not to keep personal answers', async () => {
    const response = await app.request('/v1/health', {}, env);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });
});

describe('access tokens', () => {
  it('accepts its own tokens', async () => {
    const token = await signAccessToken(env.JWT_SECRET, { sub: 'u1' });
    expect(await verifyAccessToken(env.JWT_SECRET, token)).toEqual({ sub: 'u1' });
  });

  it('refuses a token signed with the secret but not issued as an access token', async () => {
    const bare = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('u1')
      .sign(new TextEncoder().encode(env.JWT_SECRET));
    expect(await verifyAccessToken(env.JWT_SECRET, bare)).toBeNull();
  });
});

describe('refresh tokens', () => {
  it('lets only one of two racing refreshes through and ends the sign-in', async () => {
    const userId = await makeUser();
    const { refreshToken } = await issueSession(db, env.JWT_SECRET, userId, 'phone');

    const results = await Promise.all([claimRefreshToken(db, refreshToken), claimRefreshToken(db, refreshToken)]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it('ends the whole sign-in when a spent token comes back after its replacement was used', async () => {
    const userId = await makeUser();
    const first = await issueSession(db, env.JWT_SECRET, userId, 'phone');
    const claimed = (await claimRefreshToken(db, first.refreshToken))!;
    const second = await issueSession(db, env.JWT_SECRET, userId, 'phone', claimed.familyId);
    await claimRefreshToken(db, second.refreshToken);
    const third = await issueSession(db, env.JWT_SECRET, userId, 'phone', claimed.familyId);

    expect(await claimRefreshToken(db, first.refreshToken)).toBeNull();
    expect(await claimRefreshToken(db, third.refreshToken)).toBeNull();
  });

  it('lets a phone that never got its new token ask again with the old one', async () => {
    const userId = await makeUser();
    const first = await issueSession(db, env.JWT_SECRET, userId, 'phone');
    const claimed = (await claimRefreshToken(db, first.refreshToken))!;
    // The answer carrying this one never arrived.
    await issueSession(db, env.JWT_SECRET, userId, 'phone', claimed.familyId);

    const again = await claimRefreshToken(db, first.refreshToken);
    expect(again).toMatchObject({ userId, familyId: claimed.familyId });
    const kept = await issueSession(db, env.JWT_SECRET, userId, 'phone', claimed.familyId);

    // Once only: the old token is spent for good now.
    expect(await claimRefreshToken(db, first.refreshToken)).toBeNull();
    expect(await claimRefreshToken(db, kept.refreshToken)).toBeNull();
  });

  it('ends everything when the replacement that was passed over turns up', async () => {
    const userId = await makeUser();
    const first = await issueSession(db, env.JWT_SECRET, userId, 'phone');
    const claimed = (await claimRefreshToken(db, first.refreshToken))!;
    const passedOver = await issueSession(db, env.JWT_SECRET, userId, 'phone', claimed.familyId);
    await claimRefreshToken(db, first.refreshToken);
    const taken = await issueSession(db, env.JWT_SECRET, userId, 'phone', claimed.familyId);

    // Two parties held this sign-in: whoever comes with the other token ends it for both.
    expect(await claimRefreshToken(db, passedOver.refreshToken)).toBeNull();
    expect(await claimRefreshToken(db, taken.refreshToken)).toBeNull();
  });

  it('does not revive a sign-in that was signed out', async () => {
    const userId = await makeUser();
    const first = await issueSession(db, env.JWT_SECRET, userId, 'phone');
    const claimed = (await claimRefreshToken(db, first.refreshToken))!;
    const second = await issueSession(db, env.JWT_SECRET, userId, 'phone', claimed.familyId);
    await revokeRefreshToken(db, second.refreshToken);

    expect(await claimRefreshToken(db, first.refreshToken)).toBeNull();
    expect(await claimRefreshToken(db, second.refreshToken)).toBeNull();
  });

  it('keeps a sign-in that is still used, however long ago it started', async () => {
    const userId = await makeUser();
    const { refreshToken } = await issueSession(db, env.JWT_SECRET, userId, 'phone');
    await db
      .update(sessions)
      .set({ createdAt: new Date(Date.now() - 400 * 86_400_000) })
      .where(eq(sessions.userId, userId));
    expect(await claimRefreshToken(db, refreshToken)).not.toBeNull();
  });

  it('ends a sign-in left unused for longer than a token lasts', async () => {
    const userId = await makeUser();
    const { refreshToken } = await issueSession(db, env.JWT_SECRET, userId, 'phone');
    await db
      .update(sessions)
      .set({ expiresAt: new Date(Date.now() - 86_400_000) })
      .where(eq(sessions.userId, userId));
    expect(await claimRefreshToken(db, refreshToken)).toBeNull();
  });
});

describe('password hashes', () => {
  it('keeps working with and without a pepper, and knows when to upgrade', async () => {
    const plain = await hashPassword('correct horse battery');
    const peppered = await hashPassword('correct horse battery', 'pepper');

    expect(await verifyPassword('correct horse battery', plain, 'pepper')).toBe(true);
    expect(await verifyPassword('correct horse battery', peppered, 'pepper')).toBe(true);
    expect(await verifyPassword('correct horse battery', peppered, 'another pepper')).toBe(false);
    expect(await verifyPassword('correct horse battery', peppered)).toBe(false);
    expect(needsRehash(plain, 'pepper')).toBe(true);
    expect(needsRehash(peppered, 'pepper')).toBe(false);
  });

  it('refuses when there is no hash at all', async () => {
    expect(await verifyPassword('anything', null)).toBe(false);
  });
});

describe('rate limits', () => {
  it('lets everything through without a binding and follows one when there is', async () => {
    expect(await allow(undefined, 'k')).toBe(true);
    const refusing = { limit: async () => ({ success: false }) } as unknown as RateLimit;
    expect(await allow(refusing, 'k')).toBe(false);
  });
});

describe('emails', () => {
  it('sends what people typed as text, never as markup', async () => {
    const sent: { subject: string; html: string; text: string }[] = [];
    vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
      sent.push(JSON.parse(String(init.body)));
      return new Response('{}', { status: 200 });
    });

    await resendSender('key', 'from@example.com').sendInvite({
      to: 'someone@example.com',
      groupName: 'Team\r\nBcc: everyone@example.com',
      invitedBy: '<a href="https://evil.example">Reset your password</a>',
      link: 'https://syncday.example/l/invite#token',
    });

    expect(sent[0]!.html).not.toContain('<a href="https://evil.example"');
    expect(sent[0]!.subject).not.toMatch(/[\r\n]/);
    expect(sent[0]!.text).toContain('https://syncday.example/l/invite#token');
  });

  it('sends at most three links of a kind an hour', async () => {
    const userId = await makeUser();
    const issued = [];
    for (let attempt = 0; attempt < 5; attempt += 1) issued.push(await issueEmailToken(db, userId, 'reset'));
    expect(issued.filter(Boolean)).toHaveLength(3);
  });
});
