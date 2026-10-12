import { eq } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { signAccessToken } from '../auth/tokens';
import { adminAudit, users } from '../db/schema';
import app from '../index';
import { accessJwt, call, db, env, makeUser, stubServices } from './support/adminApi';

afterEach(() => vi.unstubAllGlobals());

describe('admin access', () => {
  it('turns away a request that did not come through Access', async () => {
    stubServices();
    const admin = await makeUser('admin');
    expect((await call('/stats', admin.email, {}, null)).status).toBe(403);
    expect((await call('/stats', admin.email, {}, await accessJwt(admin.email, 'other-app'))).status).toBe(403);
  });

  it('turns away someone Access let in whose account is not an admin', async () => {
    stubServices();
    const user = await makeUser();
    expect((await call('/stats', user.email)).status).toBe(403);
    expect((await call('/stats', 'stranger@example.com')).status).toBe(403);
  });

  it('stays shut when Access is not configured', async () => {
    const admin = await makeUser('admin');
    const response = await app.request(
      '/v1/admin/stats',
      { headers: { 'Cf-Access-Jwt-Assertion': await accessJwt(admin.email) } },
      { ...env, ACCESS_AUD: undefined },
    );
    expect(response.status).toBe(503);
  });
});

describe('admin data', () => {
  it('reports the headline numbers', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const response = await call('/stats', admin.email);
    expect(response.status).toBe(200);
    const stats = (await response.json()) as { users: { total: number; active: object }; pro: object };
    expect(stats.users.total).toBeGreaterThan(0);
    expect(stats.users.active).toEqual({ day: expect.any(Number), week: expect.any(Number), month: expect.any(Number) });
    expect(stats.pro).toHaveProperty('bySource');
  });

  it('finds a person by email', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const person = await makeUser();
    const response = await call(`/users?q=${person.id}`, admin.email);
    const body = (await response.json()) as { users: { id: string; plan: string }[] };
    expect(body.users.map((u) => u.id)).toEqual([person.id]);
    expect(body.users[0]!.plan).toBe('free');
  });
});

describe('free Pro from the admin', () => {
  it('grants it through RevenueCat, records it, and takes it back', async () => {
    const calls = stubServices();
    const admin = await makeUser('admin');
    const person = await makeUser();

    const granted = await call(`/users/${person.id}/promo`, admin.email, {
      method: 'POST',
      body: JSON.stringify({ duration: 'weekly' }),
    });
    expect(granted.status).toBe(200);
    expect(calls.some((c) => c.startsWith('POST') && c.endsWith('/entitlements/pro/promotional'))).toBe(true);

    const [row] = await db.select().from(users).where(eq(users.id, person.id));
    expect(row).toMatchObject({ plan: 'pro', planSource: 'promo' });

    const audit = await db.select().from(adminAudit).where(eq(adminAudit.targetUserId, person.id));
    expect(audit.map((a) => a.action)).toEqual(['promo.grant']);

    expect((await call(`/users/${person.id}/promo`, admin.email, { method: 'DELETE' })).status).toBe(200);
    const [after] = await db.select().from(users).where(eq(users.id, person.id));
    expect(after).toMatchObject({ plan: 'free', planSource: null });
  });

  it('rejects a duration RevenueCat does not know', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const person = await makeUser();
    const response = await call(`/users/${person.id}/promo`, admin.email, {
      method: 'POST',
      body: JSON.stringify({ duration: 'forever-ish' }),
    });
    expect(response.status).toBe(400);
  });
});

describe('last seen', () => {
  it('is stamped by a pull', async () => {
    const person = await makeUser();
    const token = await signAccessToken(env.JWT_SECRET, { sub: person.id, plan: 'free' });
    await app.request('/v1/sync/pull', { headers: { Authorization: `Bearer ${token}` } }, env);
    const [row] = await db.select({ seen: users.lastSeenAt }).from(users).where(eq(users.id, person.id));
    expect(row?.seen).toBeInstanceOf(Date);
  });
});
