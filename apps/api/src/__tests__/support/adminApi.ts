import { newId } from '@syncday/core';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { vi } from 'vitest';
import { createDb } from '../../db/client';
import { users } from '../../db/schema';
import app from '../../index';

export const TEAM = 'admin-test.cloudflareaccess.com';
export const AUD = 'admin-aud';

export const env = {
  DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:55432/dayo_test',
  JWT_SECRET: 'test-secret',
  APPLE_CLIENT_ID: 'com.josh.Syncday',
  GOOGLE_CLIENT_IDS: 'test-google',
  REVENUECAT_SECRET_KEY: 'sk_test',
  ACCESS_TEAM_DOMAIN: TEAM,
  ACCESS_AUD: AUD,
};

export const db = createDb(env.DATABASE_URL);

const { privateKey, publicKey } = await generateKeyPair('RS256');
const jwks = { keys: [{ ...(await exportJWK(publicKey)), kid: 'k1', alg: 'RS256' }] };

export const accessJwt = (email: string, audience = AUD) =>
  new SignJWT({ email })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setIssuer(`https://${TEAM}`)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(privateKey);

export async function makeUser(role: 'user' | 'admin' = 'user') {
  const id = newId();
  const email = `${id}@Example.com`;
  await db.insert(users).values({ id, email, role });
  return { id, email };
}

/**
 * Stands in for Cloudflare's key endpoint and RevenueCat. The subscriber has
 * Pro from a promotional grant once one was made, and nothing after a revoke.
 * `onPromo` sees each grant or revoke first and may answer it instead.
 */
export function stubServices(onPromo?: (userId: string) => Promise<Response | undefined>) {
  const granted = new Set<string>();
  const calls: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      calls.push(`${init?.method ?? 'GET'} ${url}`);
      if (url.includes('/cdn-cgi/access/certs')) return Response.json(jwks);

      const [, rawId, , , action] = new URL(url).pathname.split('/').slice(2);
      const id = decodeURIComponent(rawId!);
      const answer = action && onPromo ? await onPromo(id) : undefined;
      if (answer) return answer;
      if (action === 'promotional') granted.add(id);
      if (action === 'revoke_promotionals') granted.delete(id);
      if (action) return Response.json({});

      const entitlements = granted.has(id)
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
export async function call(path: string, email: string, init: RequestInit = {}, jwt?: string | null) {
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
