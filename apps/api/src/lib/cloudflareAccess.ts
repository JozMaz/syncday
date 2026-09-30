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

/** The token Cloudflare Access puts on every request it lets through. */
export async function verifyAccessJwt(
  token: string,
  teamDomain: string,
  audience: string,
): Promise<boolean> {
  try {
    await jwtVerify(token, keysFor(teamDomain), { issuer: `https://${teamDomain}`, audience });
    return true;
  } catch {
    return false;
  }
}
