import { newId } from '@scheduler/core';
import { eq } from 'drizzle-orm';
import { exportJWK, generateKeyPair, SignJWT, type JWK } from 'jose';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { signAccessToken } from '../auth/tokens';
import { createDb } from '../db/client';
import { adminAudit, users } from '../db/schema';
import app from '../index';

const DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:55432/scheduler_test';

const TEAM = 'admin-test.cloudflareaccess.com';
const AUD = 'admin-aud';

const env = {
  DATABASE_URL,
  JWT_SECRET: 'test-secret',
  APPLE_CLIENT_ID: 'com.josh.scheduler',
  GOOGLE_CLIENT_IDS: 'test-google',
  REVENUECAT_SECRET_KEY: 'sk_test',
  ACCESS_TEAM_DOMAIN: TEAM,
  ACCESS_AUD: AUD,
};

const db = createDb(DATABASE_URL);

let privateKey: CryptoKey;
let jwks: { keys: JWK[] };

beforeAll(async () => {
  const pair = await generateKeyPair('RS256');
  privateKey = pair.privateKey;
  jwks = { keys: [{ ...(await exportJWK(pair.publicKey)), kid: 'k1', alg: 'RS256' }] };
});

const accessJwt = (email: string, audience = AUD) =>
  new SignJWT({ email })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setIssuer(`https://${TEAM}`)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(privateKey);

async function makeUser(role: 'user' | 'admin' = 'user') {
  const id = newId();
  const email = `${id}@Example.com`;
  await db.insert(users).values({ id, email, role });
  return { id, email };
}

/**
 * Stands in for Cloudflare's key endpoint and RevenueCat. The subscriber has
 * Pro from a promotional grant once one was made, and nothing after a revoke.
 */
function stubServices() {
  const granted = new Set<string>();
  const calls: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      calls.push(`${init?.method ?? 'GET'} ${url}`);
      if (url.includes('/cdn-cgi/access/certs')) return Response.json(jwks);

      const [, id, , , action] = new URL(url).pathname.split('/').slice(2);
      if (action === 'promotional') granted.add(decodeURIComponent(id!));
      if (action === 'revoke_promotionals') granted.delete(decodeURIComponent(id!));
      if (action) return Response.json({});

      const entitlements = granted.has(decodeURIComponent(id!))
        ? {
            pro: {
              expires_date: new Date(Date.now() + 7 * 86_400_000).toISOString(),
              product_identifier: 'rc_promo_pro_weekly',
            },
          }
        : {};
      return Response.json({ subscriber: { entitlements } });
    }),
  );
  return calls;
}

/** As a person Access let through; `jwt` overrides the token, null sends none. */
async function call(path: string, email: string, init: RequestInit = {}, jwt?: string | null) {
  const assertion = jwt === undefined ? await accessJwt(email.toLowerCase()) : jwt;
  return app.request(
    `/v1/admin${path}`,
    {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(assertion ? { 'Cf-Access-Jwt-Assertion': assertion } : {}),
      },
    },
    env,
  );
}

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
