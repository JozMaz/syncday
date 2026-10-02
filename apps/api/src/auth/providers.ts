import { createRemoteJWKSet, jwtVerify } from 'jose';

const APPLE_JWKS = createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys'));
const GOOGLE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

export interface ProviderIdentity {
  subject: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
}

const asString = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

export async function verifyAppleToken(
  identityToken: string,
  clientIds: string[],
): Promise<ProviderIdentity | null> {
  try {
    const { payload } = await jwtVerify(identityToken, APPLE_JWKS, {
      issuer: 'https://appleid.apple.com',
      audience: clientIds,
    });
    if (!payload.sub) return null;
    // Apple never puts a name in the token; it hands one to the client on the
    // first authorization only, which is why the client passes it separately.
    return {
      subject: payload.sub,
      email: asString(payload.email),
      firstName: null,
      lastName: null,
      avatarUrl: null,
    };
  } catch {
    return null;
  }
}

export async function verifyGoogleToken(
  idToken: string,
  clientIds: string[],
): Promise<ProviderIdentity | null> {
  try {
    const { payload } = await jwtVerify(idToken, GOOGLE_JWKS, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience: clientIds,
    });
    if (!payload.sub) return null;
    return {
      subject: payload.sub,
      email: asString(payload.email),
      firstName: asString(payload.given_name),
      lastName: asString(payload.family_name),
      avatarUrl: asString(payload.picture),
    };
  } catch {
    return null;
  }
}
