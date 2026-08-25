import { newId } from '@scheduler/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../auth/password';
import { createDb } from '../db/client';
import { users } from '../db/schema';
import app from '../index';

const DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:55432/scheduler_test';

const env = {
  DATABASE_URL,
  JWT_SECRET: 'test-secret',
  APPLE_CLIENT_ID: 'com.josh.scheduler',
  GOOGLE_CLIENT_IDS: 'test-google',
};

const db = createDb(DATABASE_URL);

const post = (path: string, body: unknown) =>
  app.request(
    path,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    env,
  );

const form = (over: Record<string, unknown> = {}) => ({
  firstName: 'Josh',
  lastName: 'Mazur',
  email: `${newId()}@example.com`,
  password: 'correct horse battery',
  ...over,
});

beforeEach(async () => {
  await db.delete(users);
});

describe('password hashing', () => {
  it('never stores the password itself', async () => {
    const stored = await hashPassword('correct horse battery');
    expect(stored).not.toContain('correct horse battery');
    expect(stored.startsWith('pbkdf2$')).toBe(true);
  });

  it('salts, so the same password hashes differently every time', async () => {
    expect(await hashPassword('same')).not.toBe(await hashPassword('same'));
  });

  it('accepts the right password and refuses the rest', async () => {
    const stored = await hashPassword('correct horse battery');
    expect(await verifyPassword('correct horse battery', stored)).toBe(true);
    expect(await verifyPassword('Correct horse battery', stored)).toBe(false);
    expect(await verifyPassword('', stored)).toBe(false);
  });

  it('refuses an account that has no password rather than letting anyone in', async () => {
    expect(await verifyPassword('anything', null)).toBe(false);
  });

  it('survives a corrupted hash without throwing', async () => {
    expect(await verifyPassword('x', 'nonsense')).toBe(false);
    expect(await verifyPassword('x', 'pbkdf2$abc$!!$!!')).toBe(false);
  });
});

describe('registration', () => {
  it('creates an account and signs it straight in', async () => {
    const response = await post('/v1/auth/register', form());
    expect(response.status).toBe(201);

    const body = (await response.json()) as { accessToken: string; user: Record<string, unknown> };
    expect(body.accessToken).toBeTruthy();
    expect(body.user).toMatchObject({ firstName: 'Josh', lastName: 'Mazur' });
  });

  it('does not treat a typed-in address as verified', async () => {
    const response = await post('/v1/auth/register', form());
    const body = (await response.json()) as { user: { emailVerified: boolean } };
    expect(body.user.emailVerified).toBe(false);
  });

  it('reports every bad field at once', async () => {
    const response = await post('/v1/auth/register', {
      firstName: '',
      lastName: '',
      email: 'nope',
      password: 'x',
    });
    expect(response.status).toBe(400);

    const body = (await response.json()) as { fields: Record<string, string> };
    expect(Object.keys(body.fields).sort()).toEqual(['email', 'firstName', 'lastName', 'password']);
  });

  it('refuses an address that already has an account', async () => {
    const details = form();
    expect((await post('/v1/auth/register', details)).status).toBe(201);
    expect((await post('/v1/auth/register', details)).status).toBe(409);
  });

  it('treats the address as case-insensitive', async () => {
    const details = form({ email: 'Josh@Example.com' });
    await post('/v1/auth/register', details);

    const again = await post('/v1/auth/register', { ...details, email: 'josh@EXAMPLE.com' });
    expect(again.status).toBe(409);
  });

  it('never sends the hash back to the client', async () => {
    const response = await post('/v1/auth/register', form());
    expect(JSON.stringify(await response.json())).not.toContain('pbkdf2');
  });
});

describe('signing in with a password', () => {
  it('lets the account back in', async () => {
    const details = form();
    await post('/v1/auth/register', details);

    const response = await post('/v1/auth/login', {
      email: details.email,
      password: details.password,
    });
    expect(response.status).toBe(200);
  });

  it('accepts the address in any case', async () => {
    const details = form({ email: 'Casing@Example.com' });
    await post('/v1/auth/register', details);

    const response = await post('/v1/auth/login', {
      email: 'CASING@example.COM',
      password: details.password,
    });
    expect(response.status).toBe(200);
  });

  it('refuses a wrong password', async () => {
    const details = form();
    await post('/v1/auth/register', details);

    const response = await post('/v1/auth/login', {
      email: details.email,
      password: 'not the password',
    });
    expect(response.status).toBe(401);
  });

  it('says the same thing for an unknown address as for a wrong password', async () => {
    const details = form();
    await post('/v1/auth/register', details);

    const wrongPassword = await post('/v1/auth/login', {
      email: details.email,
      password: 'wrong',
    });
    const noAccount = await post('/v1/auth/login', {
      email: 'nobody@example.com',
      password: 'wrong',
    });

    expect(noAccount.status).toBe(wrongPassword.status);
    expect(await noAccount.json()).toEqual(await wrongPassword.json());
  });

  it('refuses a password on an account that only has Apple or Google', async () => {
    const id = newId();
    await db.insert(users).values({
      id,
      email: 'provider@example.com',
      googleSub: 'google-123',
      emailVerified: true,
    });

    const response = await post('/v1/auth/login', {
      email: 'provider@example.com',
      password: 'anything',
    });
    expect(response.status).toBe(401);
  });
});
