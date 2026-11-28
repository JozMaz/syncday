import { newId } from '@syncday/core';
import { SignJWT, jwtVerify } from 'jose';

const ACCESS_TTL_SECONDS = 15 * 60;
/**
 * Every refresh hands out a new token good for this long, so a sign-in lasts
 * as long as the app is opened at least this often.
 */
export const REFRESH_TTL_DAYS = 180;

const encoder = new TextEncoder();

/** Pinned on both sides, so no other token signed with this secret can pass for an access token. */
const ISSUER = 'syncday-api';
const AUDIENCE = 'syncday-app';
const TYPE = 'at+jwt';

export interface AccessClaims {
  sub: string;
}

export async function signAccessToken(secret: string, claims: AccessClaims): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256', typ: TYPE })
    .setSubject(claims.sub)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
    .sign(encoder.encode(secret));
}

export async function verifyAccessToken(
  secret: string,
  token: string,
): Promise<AccessClaims | null> {
  try {
    const { payload } = await jwtVerify(token, encoder.encode(secret), {
      algorithms: ['HS256'],
      issuer: ISSUER,
      audience: AUDIENCE,
      typ: TYPE,
      requiredClaims: ['sub', 'iat', 'exp'],
      maxTokenAge: `${ACCESS_TTL_SECONDS}s`,
    });
    return payload.sub ? { sub: payload.sub } : null;
  } catch {
    return null;
  }
}

export function createRefreshToken(): string {
  return `${newId()}.${crypto.randomUUID()}`;
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Refresh tokens are only ever stored hashed, so a DB leak cannot mint sessions. */
export const hashRefreshToken = sha256Hex;

/** URL-safe and long enough that guessing one is not a threat model. */
export function createOpaqueToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function refreshExpiry(now: Date = new Date()): Date {
  return new Date(now.getTime() + REFRESH_TTL_DAYS * 86_400_000);
}
