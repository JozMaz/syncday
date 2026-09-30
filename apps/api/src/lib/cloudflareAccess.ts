import { createRemoteJWKSet, jwtVerify } from 'jose';

const keySets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function keysFor(teamDomain: string) {
  let keys = keySets.get(teamDomain);
  if (!keys) {
    keys = createRemoteJWKSet(new URL(`https://${teamDomain}/cdn-cgi/access/certs`));
    keySets.set(teamDomain, keys);
  }
  return keys;
}

/**
 * Checks the token Cloudflare Access puts on every request it lets through and
 * returns the email it verified, or null when the token is missing or forged.
 */
export async function accessEmail(
  token: string | undefined,
  teamDomain: string,
  audience: string,
): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, keysFor(teamDomain), {
      issuer: `https://${teamDomain}`,
      audience,
    });
    return typeof payload.email === 'string' ? payload.email : null;
  } catch {
    return null;
  }
}
