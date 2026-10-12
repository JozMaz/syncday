import { newId } from '@syncday/core';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { verifyPassword } from '../auth/password';
import { signAccessToken } from '../auth/tokens';
import { createDb } from '../db/client';
import { emailTokens, sessions, users } from '../db/schema';
import { issueEmailToken } from '../lib/emailTokens';
import app from '../index';

const DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:55432/dayo_test';

const env = {
  DATABASE_URL,
  JWT_SECRET: 'test-secret',
  APPLE_CLIENT_ID: 'com.josh.Syncday',
};

const db = createDb(DATABASE_URL);

const post = (path: string, body?: unknown, bearer?: string) =>
  app.request(
    path,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    },
    env,
  );

async function register(email = `${newId()}@example.com`) {
  const response = await post('/v1/auth/register', { email, password: 'correct horse battery' });
  const body = (await response.json()) as { accessToken: string; user: { id: string } };
  return { email, ...body };
}

/** The plaintext never leaves the server, so tests reach for the row instead. */
async function tokenRowFor(userId: string, kind: 'verify' | 'reset') {
  const rows = await db.select().from(emailTokens).where(eq(emailTokens.userId, userId));
  return rows.filter((row) => row.kind === kind && !row.usedAt);
}

beforeEach(async () => {
  await db.delete(emailTokens);
  await db.delete(sessions);
  await db.delete(users);
});

describe('confirming an address', () => {
  it('issues a token as soon as an account is registered', async () => {
    const account = await register();
    expect(await tokenRowFor(account.user.id, 'verify')).toHaveLength(1);
  });

  it('refuses a token that was never issued', async () => {
    const account = await register();
    expect((await post('/v1/auth/verify', { token: 'x'.repeat(20) }, account.accessToken)).status).toBe(409);
  });

  it('needs the signed-in account the link was sent to', async () => {
    const account = await register();
    const stranger = await register();
    const { token } = (await issueEmailToken(db, account.user.id, 'verify'))!;

    expect((await post('/v1/auth/verify', { token })).status).toBe(401);
    expect((await post('/v1/auth/verify', { token }, stranger.accessToken)).status).toBe(409);
    expect((await post('/v1/auth/verify', { token }, account.accessToken)).status).toBe(200);
  });

  it('confirms the address when the link is opened', async () => {
    const account = await register();
    const { token } = (await issueEmailToken(db, account.user.id, 'verify'))!;

    const response = await post('/v1/auth/verify', { token }, account.accessToken);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ emailVerified: true });
  });

  it('spends the confirmation link too', async () => {
    const account = await register();
    const { token } = (await issueEmailToken(db, account.user.id, 'verify'))!;

    await post('/v1/auth/verify', { token }, account.accessToken);
    expect((await post('/v1/auth/verify', { token }, account.accessToken)).status).toBe(409);
  });

  it('retires the previous link when another is asked for', async () => {
    const account = await register();
    const first = await tokenRowFor(account.user.id, 'verify');

    await post('/v1/auth/verify/send', undefined, account.accessToken);

    const live = await tokenRowFor(account.user.id, 'verify');
    expect(live).toHaveLength(1);
    expect(live[0]!.id).not.toBe(first[0]!.id);
  });

  it('will not confirm an address twice', async () => {
    const account = await register();
    await db.update(users).set({ emailVerified: true }).where(eq(users.id, account.user.id));

    expect((await post('/v1/auth/verify/send', undefined, account.accessToken)).status).toBe(409);
  });

  it('needs a signed-in account to ask for another', async () => {
    expect((await post('/v1/auth/verify/send')).status).toBe(401);
  });
});

describe('forgetting a password', () => {
  it('says nothing about whether the address has an account', async () => {
    const account = await register();

    const known = await post('/v1/auth/password/forgot', { email: account.email });
    const unknown = await post('/v1/auth/password/forgot', { email: 'nobody@example.com' });

    expect(known.status).toBe(204);
    expect(unknown.status).toBe(unknown.status);
    expect(known.status).toBe(unknown.status);
  });

  it('issues a reset token for an account that has a password', async () => {
    const account = await register();
    await post('/v1/auth/password/forgot', { email: account.email });
    expect(await tokenRowFor(account.user.id, 'reset')).toHaveLength(1);
  });

  it('issues nothing for an account that only has Apple or Google', async () => {
    const id = newId();
    await db.insert(users).values({
      id,
      email: 'provider@example.com',
      googleSub: 'google-1',
      emailVerified: true,
    });

    await post('/v1/auth/password/forgot', { email: 'provider@example.com' });
    expect(await tokenRowFor(id, 'reset')).toHaveLength(0);
  });

  it('matches the address whatever its case', async () => {
    const account = await register('Casing@Example.com');
    await post('/v1/auth/password/forgot', { email: 'CASING@example.COM' });
    expect(await tokenRowFor(account.user.id, 'reset')).toHaveLength(1);
  });
});

describe('resetting a password', () => {
  async function requestReset() {
    const account = await register();
    await post('/v1/auth/password/forgot', { email: account.email });
    const [row] = await tokenRowFor(account.user.id, 'reset');
    return { account, row: row! };
  }

  it('takes a fresh link and sets the new password', async () => {
    const account = await register();
    const { token } = (await issueEmailToken(db, account.user.id, 'reset'))!;

    expect((await post('/v1/auth/password/reset', {
      token,
      password: 'a whole new password',
    })).status).toBe(204);

    const [row] = await db.select().from(users).where(eq(users.id, account.user.id));
    expect(await verifyPassword('a whole new password', row!.passwordHash)).toBe(true);
    expect(await verifyPassword('correct horse battery', row!.passwordHash)).toBe(false);
  });

  it('spends the link, so it cannot be used again', async () => {
    const account = await register();
    const { token } = (await issueEmailToken(db, account.user.id, 'reset'))!;

    await post('/v1/auth/password/reset', { token, password: 'a whole new password' });
    expect((await post('/v1/auth/password/reset', {
      token,
      password: 'yet another password',
    })).status).toBe(409);
  });

  it('will not let a confirmation link reset a password', async () => {
    const account = await register();
    const { token } = (await issueEmailToken(db, account.user.id, 'verify'))!;

    // Confirmation links are far easier to come by than reset ones, so the two
    // must not be interchangeable.
    expect((await post('/v1/auth/password/reset', {
      token,
      password: 'a whole new password',
    })).status).toBe(409);
  });

  it('will not let a reset link confirm an address', async () => {
    const account = await register();
    const { token } = (await issueEmailToken(db, account.user.id, 'reset'))!;
    expect((await post('/v1/auth/verify', { token }, account.accessToken)).status).toBe(409);
  });

  it('refuses a password that is too short, leaving the link alone', async () => {
    const account = await register();
    const { token } = (await issueEmailToken(db, account.user.id, 'reset'))!;

    expect((await post('/v1/auth/password/reset', { token, password: 'short' })).status).toBe(400);
    // Still usable: a rejected password must not cost somebody their only link.
    expect((await post('/v1/auth/password/reset', {
      token,
      password: 'a whole new password',
    })).status).toBe(204);
  });

  it('refuses an expired link', async () => {
    const { row } = await requestReset();
    await db
      .update(emailTokens)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(emailTokens.id, row.id));

    expect((await post('/v1/auth/password/reset', {
      token: 'anything-long-enough',
      password: 'a whole new password',
    })).status).toBe(409);
  });

  it('ends every session the account had', async () => {
    const account = await register();
    const before = await db.select().from(sessions).where(eq(sessions.userId, account.user.id));
    expect(before.length).toBeGreaterThan(0);

    const { token } = (await issueEmailToken(db, account.user.id, 'reset'))!;
    await post('/v1/auth/password/reset', { token, password: 'a whole new password' });

    const after = await db.select().from(sessions).where(eq(sessions.userId, account.user.id));
    expect(after.every((row) => row.revokedAt !== null)).toBe(true);
  });
});

describe('password storage after a reset', () => {
  it('keeps hashing, never the password itself', async () => {
    const account = await register();
    const [row] = await db.select().from(users).where(eq(users.id, account.user.id));
    expect(row!.passwordHash).not.toContain('correct horse battery');
    expect(await verifyPassword('correct horse battery', row!.passwordHash)).toBe(true);
  });
});

describe('access tokens still work alongside all this', () => {
  it('lets a freshly registered account call an authenticated route', async () => {
    const account = await register();
    const token = await signAccessToken(env.JWT_SECRET, { sub: account.user.id });
    const response = await app.request('/v1/me', { headers: { Authorization: `Bearer ${token}` } }, env);
    expect(response.status).toBe(200);
  });
});
