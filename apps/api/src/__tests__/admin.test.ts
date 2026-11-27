import { eq } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { signAccessToken } from '../auth/tokens';
import { adminAudit, dailyActivity, users } from '../db/schema';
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
    const stats = (await response.json()) as { users: { total: number; active: object }; plans: object };
    expect(stats.users.total).toBeGreaterThan(0);
    expect(stats.users.active).toEqual({ day: expect.any(Number), week: expect.any(Number), month: expect.any(Number) });
    expect(stats.plans).toHaveProperty('bySource');
  });

  it('gives a point for every day of the chosen range, ending today', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const response = await call('/stats?days=7', admin.email);
    const stats = (await response.json()) as {
      users: { total: number };
      series: { day: string; signups: number; total: number }[];
    };
    expect(stats.series).toHaveLength(7);
    const today = stats.series.at(-1)!;
    expect(today.day).toBe(new Date().toISOString().slice(0, 10));
    expect(today.signups).toBeGreaterThan(0);
    expect(today.total).toBe(stats.users.total);
  });

  it('counts paying people by plan and by how they got it', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const buyer = await makeUser();
    const expires = new Date(Date.now() + 30 * 86_400_000);
    await db.update(users).set({ plan: 'team', planSource: 'store', planExpiresAt: expires }).where(eq(users.id, buyer.id));
    const stats = (await (await call('/stats', admin.email)).json()) as {
      plans: { byPlan: Record<string, number>; bySource: Record<string, number> };
    };
    expect(stats.plans.byPlan.team).toBeGreaterThan(0);
    expect(stats.plans.bySource.store).toBeGreaterThan(0);
  });

  it('leaves a tester out of the numbers, and counts them again when asked', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const tester = await makeUser();
    const totals = async () => {
      const { users } = (await (await call('/stats', admin.email)).json()) as { users: { total: number; testers: number } };
      return { total: users.total, testers: users.testers };
    };
    const before = await totals();

    const toggle = (counted: boolean) =>
      call(`/users/${tester.id}/stats`, admin.email, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ counted }),
      });
    expect((await toggle(false)).status).toBe(204);
    expect(await totals()).toEqual({ total: before.total - 1, testers: before.testers + 1 });
    const [entry] = await db.select().from(adminAudit).where(eq(adminAudit.targetUserId, tester.id));
    expect(entry).toMatchObject({ action: 'user.stats', details: { counted: false } });

    expect((await toggle(true)).status).toBe(204);
    expect(await totals()).toEqual(before);
  });

  it('turns down a range it does not offer', async () => {
    stubServices();
    const admin = await makeUser('admin');
    expect((await call('/stats?days=12', admin.email)).status).toBe(400);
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
    const token = await signAccessToken(env.JWT_SECRET, { sub: person.id });
    await app.request('/v1/sync/pull', { headers: { Authorization: `Bearer ${token}` } }, env);
    const [row] = await db.select({ seen: users.lastSeenAt }).from(users).where(eq(users.id, person.id));
    expect(row?.seen).toBeInstanceOf(Date);
  });

  it('counts a person once a day however many pulls arrive together', async () => {
    const person = await makeUser();
    const before = await activeToday();
    await Promise.all([pull(person.id), pull(person.id), pull(person.id)]);
    await pull(person.id);
    expect(await activeToday()).toBe(before + 1);
  });

  it('never counts a tester as active', async () => {
    const tester = await makeUser();
    await db.update(users).set({ excludedFromStats: true }).where(eq(users.id, tester.id));
    const before = await activeToday();
    await pull(tester.id);
    expect(await activeToday()).toBe(before);
  });

  it('counts someone again when they come back on a later day', async () => {
    const person = await makeUser();
    await db.update(users).set({ lastSeenAt: new Date(Date.now() - 2 * 86_400_000) }).where(eq(users.id, person.id));
    const before = await activeToday();
    await pull(person.id);
    expect(await activeToday()).toBe(before + 1);
  });
});

async function pull(userId: string) {
  const token = await signAccessToken(env.JWT_SECRET, { sub: userId });
  await app.request('/v1/sync/pull', { headers: { Authorization: `Bearer ${token}` } }, env);
}

async function activeToday() {
  const today = new Date().toISOString().slice(0, 10);
  const [row] = await db.select({ n: dailyActivity.users }).from(dailyActivity).where(eq(dailyActivity.day, today));
  return row?.n ?? 0;
}
