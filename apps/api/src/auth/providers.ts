import { createRemoteJWKSet, jwtVerify } from 'jose';
import { sha256Hex } from './tokens';

/** A slow first fetch from a cold isolate should not cost someone their sign-in. */
const APPLE_JWKS = createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys'), { timeoutDuration: 10_000 });

/**
 * Apple's clock and ours may disagree by a moment, and a token issued a second
 * "in the future" would otherwise fail its first try and pass the next.
 */
const CLOCK_TOLERANCE_S = 60;

export interface ProviderIdentity {
  subject: string;
  email: string | null;
  /** Only when the provider itself says it checked the address. */
  emailVerified: boolean;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
}

const asString = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

const isTrue = (value: unknown) => value === true || value === 'true';

/**
 * The app hashes a fresh random nonce into the Apple request and sends the raw
 * value here, so a token lifted from a log or a proxy cannot be traded for a
 * session: the thief does not have the nonce it was issued for.
 */
export async function verifyAppleToken(
  identityToken: string,
  clientIds: string[],
  nonce: string,
): Promise<ProviderIdentity | null> {
  try {
    const { payload } = await jwtVerify(identityToken, APPLE_JWKS, {
      algorithms: ['RS256'],
      issuer: 'https://appleid.apple.com',
      audience: clientIds,
      maxTokenAge: '10m',
      clockTolerance: CLOCK_TOLERANCE_S,
    });
    if (!payload.sub) return refused('no subject');
    if (payload.nonce !== (await sha256Hex(nonce))) return refused('nonce mismatch');
    // Apple never puts a name in the token; it hands one to the client on the
    // first authorization only, which is why the client passes it separately.
    return {
      subject: payload.sub,
      email: asString(payload.email),
      emailVerified: isTrue(payload.email_verified),
      firstName: null,
      lastName: null,
      avatarUrl: null,
    };
  } catch (error) {
    const { code, claim } = error as { code?: string; claim?: string };
    return refused(`${code ?? (error as Error).name ?? 'unknown'}${claim ? ` (${claim})` : ''}`);
  }
}

/** Says why, never what: no token, nonce or address reaches the log. */
function refused(reason: string): null {
  console.warn(`apple sign-in refused: ${reason}`);
  return null;
}
