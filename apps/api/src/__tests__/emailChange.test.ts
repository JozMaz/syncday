import { newId } from '@syncday/core';
import { and, eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDb } from '../db/client';
import { emailTokens, sessions, users } from '../db/schema';
import app from '../index';
import { issueEmailToken } from '../lib/emailTokens';

const DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:55432/dayo_test';

const env = { DATABASE_URL, JWT_SECRET: 'test-secret', APPLE_CLIENT_ID: 'com.josh.Syncday' };
const PASSWORD = 'correct horse battery';

const db = createDb(DATABASE_URL);

const post = (path: string, body: unknown, bearer?: string, extraEnv = {}) =>
  app.request(
    path,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) },
      body: JSON.stringify(body),
    },
    { ...env, ...extraEnv },
  );

async function register(email = `${newId()}@example.com`) {
  const response = await post('/v1/auth/register', { email, password: PASSWORD });
  const body = (await response.json()) as { accessToken: string; user: { id: string } };
  return { email, id: body.user.id, token: body.accessToken };
}

const emailOf = async (id: string) =>
  (await db.select({ email: users.email, verified: users.emailVerified }).from(users).where(eq(users.id, id)))[0]!;

const liveChangeLinks = async (id: string) =>
  (await db.select().from(emailTokens).where(and(eq(emailTokens.userId, id), eq(emailTokens.kind, 'email')))).filter(
    (row) => !row.usedAt,
  );

beforeEach(async () => {
  await db.delete(emailTokens);
  await db.delete(sessions);
  await db.delete(users);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('asking to change the address', () => {
  it('needs a signed-in account and its password', async () => {
    const account = await register();

    expect((await post('/v1/auth/email/change', { email: 'new@example.com', password: PASSWORD })).status).toBe(401);
    expect(
      (await post('/v1/auth/email/change', { email: 'new@example.com', password: 'wrong guess' }, account.token)).status,
    ).toBe(403);
    expect((await post('/v1/auth/email/change', { email: 'new@example.com' }, account.token)).status).toBe(403);
    expect(await liveChangeLinks(account.id)).toHaveLength(0);
  });

  it('sends a link for the new address and changes nothing yet', async () => {
    const account = await register();

    const response = await post('/v1/auth/email/change', { email: ' New@Example.com ', password: PASSWORD }, account.token);
    expect(response.status).toBe(200);

    const [link] = await liveChangeLinks(account.id);
    expect(link?.newEmail).toBe('new@example.com');
    expect((await emailOf(account.id)).email).toBe(account.email);
  });

  it('refuses an address that is not one, is already theirs, or belongs to someone else', async () => {
    const account = await register();
    const other = await register();

    const ask = (email: string) => post('/v1/auth/email/change', { email, password: PASSWORD }, account.token);
    expect((await ask('not an address')).status).toBe(400);
    expect((await ask(account.email.toUpperCase())).status).toBe(409);
    expect((await ask(other.email)).status).toBe(409);
  });
});

describe('opening the link', () => {
  it('switches the address, confirmed, and signs in with it from then on', async () => {
    const account = await register();
    const { token } = (await issueEmailToken(db, account.id, 'email', new Date(), 'fixed@example.com'))!;

    const response = await post('/v1/auth/email/confirm', { token }, account.token);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ email: 'fixed@example.com', emailVerified: true });

    expect((await post('/v1/auth/login', { email: 'fixed@example.com', password: PASSWORD })).status).toBe(200);
    expect((await post('/v1/auth/login', { email: account.email, password: PASSWORD })).status).toBe(401);
  });

  it('works once, and only for the account that asked', async () => {
    const account = await register();
    const stranger = await register();
    const { token } = (await issueEmailToken(db, account.id, 'email', new Date(), 'fixed@example.com'))!;

    expect((await post('/v1/auth/email/confirm', { token }, stranger.token)).status).toBe(409);
    expect((await post('/v1/auth/email/confirm', { token }, account.token)).status).toBe(200);
    expect((await post('/v1/auth/email/confirm', { token }, account.token)).status).toBe(409);
  });

  it('will not take an address someone registered in the meantime', async () => {
    const account = await register();
    const { token } = (await issueEmailToken(db, account.id, 'email', new Date(), 'wanted@example.com'))!;
    await register('Wanted@example.com');

    expect((await post('/v1/auth/email/confirm', { token }, account.token)).status).toBe(409);
    expect((await emailOf(account.id)).email).toBe(account.email);
  });

  it('retires a confirmation link still out for the old address', async () => {
    const account = await register();
    const { token } = (await issueEmailToken(db, account.id, 'email', new Date(), 'fixed@example.com'))!;
    await post('/v1/auth/email/confirm', { token }, account.token);

    const verifyLinks = await db
      .select()
      .from(emailTokens)
      .where(and(eq(emailTokens.userId, account.id), eq(emailTokens.kind, 'verify')));
    expect(verifyLinks.every((row) => row.usedAt !== null)).toBe(true);
  });

  it('tells a confirmed old address, and leaves an unconfirmed one alone', async () => {
    const sent: { to: string; text: string }[] = [];
    vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
      sent.push(JSON.parse(String(init.body)));
      return new Response('{}', { status: 200 });
    });
    const mail = { RESEND_API_KEY: 'key' };

    const typo = await register();
    const first = (await issueEmailToken(db, typo.id, 'email', new Date(), 'typo-fixed@example.com'))!;
    await post('/v1/auth/email/confirm', { token: first.token }, typo.token, mail);
    expect(sent.filter((message) => message.to === typo.email)).toHaveLength(0);

    const confirmed = await register();
    await db.update(users).set({ emailVerified: true }).where(eq(users.id, confirmed.id));
    const second = (await issueEmailToken(db, confirmed.id, 'email', new Date(), 'moved@example.com'))!;
    await post('/v1/auth/email/confirm', { token: second.token }, confirmed.token, mail);

    const notice = sent.find((message) => message.to === confirmed.email);
    expect(notice?.text).toContain('m•••@example.com');
    expect(notice?.text).not.toContain('moved@example.com');
  });
});
