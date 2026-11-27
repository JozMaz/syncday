import { newId } from '@syncday/core';
import { eq } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDb } from '../db/client';
import { users } from '../db/schema';
import { signAccessToken } from '../auth/tokens';
import { effectivePlan, RENEWAL_GRACE_MS } from '../lib/planSync';
import { secretsMatch } from '../lib/revenuecat';
import app from '../index';

const DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:55432/dayo_test';

const env = {
  DATABASE_URL,
  JWT_SECRET: 'test-secret',
  APPLE_CLIENT_ID: 'com.josh.Syncday',
  GOOGLE_CLIENT_IDS: 'test-google',
  REVENUECAT_WEBHOOK_AUTH: 'Bearer hook-secret',
  REVENUECAT_SECRET_KEY: 'sk_test',
};

const db = createDb(DATABASE_URL);

async function makeUser(plan: 'free' | 'pro' = 'free') {
  const id = newId();
  await db.insert(users).values({ id, email: `${id}@example.com`, plan });
  return id;
}

const planOf = async (id: string) =>
  (await db.select({ plan: users.plan }).from(users).where(eq(users.id, id)))[0]?.plan;

/** Answers RevenueCat's subscriber lookup with the given expiry per account. */
function stubRevenueCat(expiries: Record<string, string | null | undefined>) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const id = decodeURIComponent(url.split('/').pop()!);
      const expiry = expiries[id];
      const entitlements = expiry === undefined ? {} : { pro: { expires_date: expiry } };
      return new Response(JSON.stringify({ subscriber: { entitlements } }));
    }),
  );
}

const post = (event: Record<string, unknown>, auth = env.REVENUECAT_WEBHOOK_AUTH) =>
  app.request(
    '/v1/webhooks/revenuecat',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: auth },
      body: JSON.stringify({ event }),
    },
    env,
  );

const future = new Date(Date.now() + 30 * 86_400_000).toISOString();
const past = new Date(Date.now() - 86_400_000).toISOString();

afterEach(() => vi.unstubAllGlobals());

describe('RevenueCat webhook', () => {
  it('rejects a request without the shared secret', async () => {
    stubRevenueCat({});
    expect((await post({ app_user_id: 'x' }, 'Bearer wrong')).status).toBe(401);
  });

  it('upgrades an account with an active entitlement', async () => {
    const id = await makeUser();
    stubRevenueCat({ [id]: future });
    expect((await post({ type: 'INITIAL_PURCHASE', app_user_id: id })).status).toBe(200);
    expect(await planOf(id)).toBe('pro');
  });

  it('upgrades to team when the team entitlement is active too', async () => {
    const id = await makeUser('pro');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            subscriber: { entitlements: { pro: { expires_date: future }, team: { expires_date: future } } },
          }),
        ),
      ),
    );
    await post({ type: 'PRODUCT_CHANGE', app_user_id: id });
    expect(await planOf(id)).toBe('team');
  });

  it('lets a sandbox purchase lift only a tester, and a store purchase anyone', async () => {
    const sandboxed = (isSandbox: boolean) =>
      vi.stubGlobal(
        'fetch',
        vi.fn(async () =>
          Response.json({
            subscriber: {
              entitlements: { pro: { expires_date: future, product_identifier: 'syncday_pro_monthly' } },
              subscriptions: { syncday_pro_monthly: { is_sandbox: isSandbox } },
            },
          }),
        ),
      );
    const customer = await makeUser();
    const tester = await makeUser();
    await db.update(users).set({ excludedFromStats: true }).where(eq(users.id, tester));

    sandboxed(true);
    await post({ type: 'INITIAL_PURCHASE', app_user_id: customer });
    await post({ type: 'INITIAL_PURCHASE', app_user_id: tester });
    expect(await planOf(customer)).toBe('free');
    expect(await planOf(tester)).toBe('pro');

    sandboxed(false);
    await post({ type: 'INITIAL_PURCHASE', app_user_id: customer });
    expect(await planOf(customer)).toBe('pro');
  });

  it('treats a lifetime entitlement as pro', async () => {
    const id = await makeUser();
    stubRevenueCat({ [id]: null });
    await post({ type: 'NON_RENEWING_PURCHASE', app_user_id: id });
    expect(await planOf(id)).toBe('pro');
  });

  it('downgrades once the entitlement has lapsed, whatever the event says', async () => {
    const id = await makeUser('pro');
    stubRevenueCat({ [id]: past });
    await post({ type: 'RENEWAL', app_user_id: id });
    expect(await planOf(id)).toBe('free');
  });

  it('acknowledges an account it does not know', async () => {
    stubRevenueCat({});
    const response = await post({ type: 'TEST', app_user_id: 'nobody' });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ updated: 0 });
  });

  it('moves the plan on a transfer', async () => {
    const from = await makeUser('pro');
    const to = await makeUser();
    stubRevenueCat({ [to]: future });
    await post({ type: 'TRANSFER', transferred_from: [from], transferred_to: [to] });
    expect(await planOf(from)).toBe('free');
    expect(await planOf(to)).toBe('pro');
  });
});

describe('plan sync after a purchase', () => {
  const sync = async (id: string, extra: Record<string, string> = {}) =>
    app.request(
      '/v1/me/plan/sync',
      { method: 'POST', headers: { Authorization: `Bearer ${await signAccessToken(env.JWT_SECRET, { sub: id })}` } },
      { ...env, ...extra },
    );

  it('needs a signed-in account', async () => {
    const response = await app.request('/v1/me/plan/sync', { method: 'POST' }, env);
    expect(response.status).toBe(401);
  });

  it('stores the plan RevenueCat reports and returns the account', async () => {
    const id = await makeUser();
    stubRevenueCat({ [id]: future });
    const response = await sync(id);
    expect(response.status).toBe(200);
    expect(((await response.json()) as { plan: string }).plan).toBe('pro');
    expect(await planOf(id)).toBe('pro');
  });

  it('says so when RevenueCat cannot be reached, and keeps the plan', async () => {
    const id = await makeUser('pro');
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 500 })));
    expect((await sync(id)).status).toBe(502);
    expect(await planOf(id)).toBe('pro');
  });
});

describe('effectivePlan', () => {
  const now = Date.now();
  const at = (offset: number) => new Date(now + offset);

  it('keeps a renewing plan through the grace after its expiry', () => {
    expect(effectivePlan({ plan: 'pro', planExpiresAt: at(-RENEWAL_GRACE_MS + 60_000) }, now)).toBe('pro');
  });

  it('lapses once the grace is over', () => {
    expect(effectivePlan({ plan: 'team', planExpiresAt: at(-RENEWAL_GRACE_MS) }, now)).toBe('free');
  });

  it('never lapses a plan without an expiry', () => {
    expect(effectivePlan({ plan: 'pro', planExpiresAt: null }, now)).toBe('pro');
  });
});

describe('secretsMatch', () => {
  it('matches only the exact secret', () => {
    expect(secretsMatch('abc', 'abc')).toBe(true);
    expect(secretsMatch('abd', 'abc')).toBe(false);
    expect(secretsMatch('ab', 'abc')).toBe(false);
    expect(secretsMatch(undefined, 'abc')).toBe(false);
  });
});
