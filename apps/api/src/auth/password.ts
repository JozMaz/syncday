const encoder = new TextEncoder();

/**
 * PBKDF2 rather than bcrypt or argon2: it is the only serious choice available
 * through WebCrypto, which is all a Worker has, and 100k rounds is the most a
 * Worker allows. To make up for that, a secret pepper held outside the
 * database is mixed in, so a copy of the database alone cannot be cracked.
 * The scheme and cost are stored with each hash, so older hashes keep working
 * and are upgraded on the next successful sign-in.
 */
const ITERATIONS = 100_000;
const KEY_BITS = 256;
const SALT_BYTES = 16;
const PLAIN = 'pbkdf2';
const PEPPERED = 'pbkdf2p';

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));

const fromBase64 = (value: string) =>
  Uint8Array.from(atob(value), (character) => character.charCodeAt(0));

async function peppered(password: string, pepper: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(pepper),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(password.normalize('NFC'))));
}

async function derive(secret: Uint8Array, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey('raw', secret as BufferSource, 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations },
    key,
    KEY_BITS,
  );
  return new Uint8Array(bits);
}

async function secretFor(scheme: string, password: string, pepper: string | undefined) {
  if (scheme === PLAIN) return encoder.encode(password);
  if (scheme === PEPPERED && pepper) return peppered(password, pepper);
  return null;
}

export async function hashPassword(password: string, pepper?: string): Promise<string> {
  const scheme = pepper ? PEPPERED : PLAIN;
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await derive((await secretFor(scheme, password, pepper))!, salt, ITERATIONS);
  return [scheme, ITERATIONS, toBase64(salt), toBase64(hash)].join('$');
}

/** Compares in constant time, so a wrong password cannot be found byte by byte. */
function equal(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;

  let difference = 0;
  for (let index = 0; index < a.length; index += 1) {
    difference |= a[index]! ^ b[index]!;
  }
  return difference === 0;
}

/**
 * Checked against when there is no account or no password, so a missing
 * account takes as long to refuse as a wrong password.
 */
const DUMMY_HASH = `${PLAIN}$${ITERATIONS}$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=`;

export async function verifyPassword(
  password: string,
  stored: string | null,
  pepper?: string,
): Promise<boolean> {
  const [scheme, iterations, salt, hash] = (stored ?? DUMMY_HASH).split('$');
  if (!scheme || !iterations || !salt || !hash) return false;

  const rounds = Number(iterations);
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > ITERATIONS) return false;

  try {
    const secret = await secretFor(scheme, password, pepper);
    if (!secret) return false;
    const derived = await derive(secret, fromBase64(salt), rounds);
    return stored !== null && equal(derived, fromBase64(hash));
  } catch {
    return false;
  }
}

/** Whether a stored hash should be replaced with one made the current way. */
export function needsRehash(stored: string, pepper?: string): boolean {
  const [scheme, iterations] = stored.split('$');
  return Number(iterations) < ITERATIONS || (Boolean(pepper) && scheme !== PEPPERED);
}
