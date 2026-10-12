import { decodeJwt, importPKCS8, SignJWT } from 'jose';
import type { Env } from '../lib/env';

const APPLE = 'https://appleid.apple.com';

type AppleKeyEnv = Pick<Env, 'APPLE_SIGNIN_KEY' | 'APPLE_SIGNIN_KEY_ID' | 'APPLE_TEAM_ID' | 'APNS_TEAM_ID' | 'APPLE_CLIENT_ID'>;

/** The bundle id the app signs in with: the last configured client id, earlier ones being past names. */
const clientId = (env: AppleKeyEnv) => env.APPLE_CLIENT_ID.split(',').map((id) => id.trim()).filter(Boolean).at(-1)!;

export const canTalkToApple = (env: AppleKeyEnv) =>
  Boolean(env.APPLE_SIGNIN_KEY && env.APPLE_SIGNIN_KEY_ID && (env.APPLE_TEAM_ID ?? env.APNS_TEAM_ID));

/** Apple's "client secret": a short-lived JWT signed with the Sign in with Apple key. */
async function clientSecret(env: AppleKeyEnv): Promise<string> {
  const key = await importPKCS8(env.APPLE_SIGNIN_KEY!, 'ES256');
  return new SignJWT({})
    .setProtectedHeader({ alg: 'ES256', kid: env.APPLE_SIGNIN_KEY_ID! })
    .setIssuer((env.APPLE_TEAM_ID ?? env.APNS_TEAM_ID)!)
    .setSubject(clientId(env))
    .setAudience(APPLE)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(key);
}

async function post(path: string, form: Record<string, string>) {
  return fetch(`${APPLE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(form),
  });
}

/**
 * Trades a fresh authorization code for Apple's tokens. Succeeding proves the
 * person just signed in with Apple again; the subject says as whom.
 */
export async function redeemAppleCode(
  env: AppleKeyEnv,
  code: string,
): Promise<{ subject: string; refreshToken: string | null } | null> {
  const response = await post('/auth/token', {
    client_id: clientId(env),
    client_secret: await clientSecret(env),
    code,
    grant_type: 'authorization_code',
  });
  if (!response.ok) return null;
  const body = (await response.json()) as { id_token?: string; refresh_token?: string };
  if (!body.id_token) return null;
  const subject = decodeJwt(body.id_token).sub;
  return subject ? { subject, refreshToken: body.refresh_token ?? null } : null;
}

/** Ends the app's access to the person's Apple ID, as App Review asks on account deletion. */
export async function revokeAppleToken(env: AppleKeyEnv, refreshToken: string): Promise<void> {
  await post('/auth/revoke', {
    client_id: clientId(env),
    client_secret: await clientSecret(env),
    token: refreshToken,
    token_type_hint: 'refresh_token',
  });
}
