import { eq } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { adminAudit } from '../db/schema';
import app from '../index';
import { AUD, TEAM, accessJwt, call, db, env, makeUser, stubServices } from './support/adminApi';

afterEach(() => vi.unstubAllGlobals());

describe('local development bypass', () => {
  const bypassEnv = (email: string, overrides: Record<string, string | undefined> = {}) => ({
    ...env,
    ACCESS_TEAM_DOMAIN: undefined,
    ACCESS_AUD: undefined,
    ACCESS_DEV_BYPASS: '1',
    ACCESS_DEV_EMAIL: email,
    ...overrides,
  });

  it('lets a loopback request in while Access is unset', async () => {
    const admin = await makeUser('admin');
    for (const host of ['http://localhost:8787', 'http://127.0.0.1:8787']) {
      expect((await app.request(`${host}/v1/admin/stats`, {}, bypassEnv(admin.email))).status).toBe(200);
    }
  });

  it('is ignored on any other host', async () => {
    const admin = await makeUser('admin');
    const response = await app.request('https://api.syncday.app/v1/admin/stats', {}, bypassEnv(admin.email));
    expect(response.status).toBe(503);
  });

  it('is ignored once an Access audience is configured', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const response = await app.request(
      'http://localhost/v1/admin/stats',
      {},
      bypassEnv(admin.email, { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD }),
    );
    expect(response.status).toBe(403);
  });
});

describe('writes that are not JSON', () => {
  const send = async (method: string, path: string, contentType: string | null, email: string) =>
    app.request(
      `/v1/admin${path}`,
      {
        method,
        headers: {
          ...(contentType ? { 'Content-Type': contentType } : {}),
          'Cf-Access-Jwt-Assertion': await accessJwt(email.toLowerCase()),
        },
        body: method === 'POST' ? JSON.stringify({ duration: 'lifetime' }) : undefined,
      },
      env,
    );

  it('are refused before anything is granted or recorded', async () => {
    const calls = stubServices();
    const admin = await makeUser('admin');
    const person = await makeUser();

    for (const type of ['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data; boundary=x']) {
      expect((await send('POST', `/users/${person.id}/promo`, type, admin.email)).status).toBe(415);
    }
    expect((await send('DELETE', `/users/${person.id}/promo`, null, admin.email)).status).toBe(415);

    expect(calls.some((c) => c.includes('/entitlements/'))).toBe(false);
    expect(await db.select().from(adminAudit).where(eq(adminAudit.targetUserId, person.id))).toEqual([]);
  });

  it('accepts JSON with a charset, and reads without a type', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const person = await makeUser();
    const promo = await send('POST', `/users/${person.id}/promo`, 'application/json; charset=utf-8', admin.email);
    expect(promo.status).toBe(200);
    expect((await send('GET', '/stats', null, admin.email)).status).toBe(200);
  });
});

describe('the admin audit trail', () => {
  const auditOf = (userId: string) =>
    db.select().from(adminAudit).where(eq(adminAudit.targetUserId, userId)).orderBy(adminAudit.createdAt);

  it('records a grant before RevenueCat is asked, and what came of it', async () => {
    let seenByRevenueCat: unknown[] = [];
    stubServices(async (userId) => {
      seenByRevenueCat = await auditOf(userId);
      return undefined;
    });
    const admin = await makeUser('admin');
    const person = await makeUser();

    await call(`/users/${person.id}/promo`, admin.email, {
      method: 'POST',
      body: JSON.stringify({ duration: 'weekly' }),
    });

    expect(seenByRevenueCat).toEqual([
      expect.objectContaining({ action: 'promo.grant', details: { duration: 'weekly', outcome: 'pending' } }),
    ]);
    expect((await auditOf(person.id))[0]?.details).toEqual({ duration: 'weekly', outcome: 'ok' });
  });

  it('keeps a failed grant on record but out of the history', async () => {
    stubServices(async () => new Response('nope', { status: 500 }));
    const admin = await makeUser('admin');
    const person = await makeUser();

    const response = await call(`/users/${person.id}/promo`, admin.email, {
      method: 'POST',
      body: JSON.stringify({ duration: 'weekly' }),
    });
    expect(response.status).toBe(500);
    expect((await auditOf(person.id)).map((row) => row.details)).toEqual([
      { duration: 'weekly', outcome: 'failed' },
    ]);

    const detail = (await (await call(`/users/${person.id}`, admin.email)).json()) as { history: unknown[] };
    expect(detail.history).toEqual([]);
  });

  it('refuses to revoke for somebody who does not exist', async () => {
    const calls = stubServices();
    const admin = await makeUser('admin');
    const response = await call('/users/no-such-person/promo', admin.email, { method: 'DELETE' });
    expect(response.status).toBe(404);
    expect(calls.some((c) => c.includes('/entitlements/'))).toBe(false);
  });

  it('writes down every look at a person, without listing it as a promo', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const person = await makeUser();

    expect((await call(`/users/${person.id}`, admin.email)).status).toBe(200);
    expect(await auditOf(person.id)).toEqual([
      expect.objectContaining({ action: 'user.view', adminId: admin.id }),
    ]);

    const promos = (await (await call('/promos', admin.email)).json()) as { history: { action: string }[] };
    expect(promos.history.map((entry) => entry.action)).not.toContain('user.view');
  });
});

describe('admin search', () => {
  it('refuses an overlong query', async () => {
    stubServices();
    const admin = await makeUser('admin');
    expect((await call(`/users?q=${'a'.repeat(101)}`, admin.email)).status).toBe(400);
  });

  it('treats % and _ as plain characters', async () => {
    stubServices();
    const admin = await makeUser('admin');
    for (const wildcard of ['%', '_', '\\']) {
      const response = await call(`/users?q=${encodeURIComponent(wildcard)}`, admin.email);
      expect(((await response.json()) as { users: unknown[] }).users).toEqual([]);
    }
  });
});
