export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export type ImagePayload =
  | { ok: true; bytes: Uint8Array; contentType: string }
  | { ok: false; reason: string };

const normalise = (value: string) => value.split(';')[0]!.trim().toLowerCase();

/**
 * Validates and decodes what the app sends for an avatar.
 *
 * Base64 rather than raw bytes because React Native rewrites `Content-Type`
 * from the blob it is given, and a blob read off a `file://` URI usually has
 * none — so the type has to travel inside the body, where nothing can rewrite
 * it.
 */
export function parseImagePayload(
  mimeType: unknown,
  data: unknown,
  maxBytes = MAX_IMAGE_BYTES,
): ImagePayload {
  if (typeof mimeType !== 'string' || typeof data !== 'string') {
    return { ok: false, reason: 'An image and its type are both required' };
  }

  const contentType = normalise(mimeType);
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(contentType)) {
    return { ok: false, reason: `${contentType || 'That'} is not a supported image format` };
  }

  // Refused before decoding, so an oversized upload is never copied around.
  if (data.length > Math.ceil(maxBytes / 3) * 4 + 1024) return { ok: false, reason: 'That image is too large' };

  // Whitespace survives a JSON round trip from some clients and breaks atob.
  const clean = data.replace(/\s/g, '');
  if (!clean) return { ok: false, reason: 'The image is empty' };

  let binary: string;
  try {
    binary = atob(clean);
  } catch {
    return { ok: false, reason: 'The image could not be read' };
  }

  if (binary.length === 0) return { ok: false, reason: 'The image is empty' };
  if (binary.length > maxBytes) return { ok: false, reason: 'That image is too large' };

  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  if (!looksLike(contentType, bytes)) return { ok: false, reason: 'That file is not the image it claims to be' };

  return { ok: true, bytes, contentType };
}

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((byte, index) => bytes[offset + index] === byte);

/** The file's own first bytes have to agree with the type it was sent as. */
function looksLike(contentType: string, bytes: Uint8Array): boolean {
  switch (contentType) {
    case 'image/jpeg':
      return startsWith(bytes, [0xff, 0xd8, 0xff]);
    case 'image/png':
      return startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'image/webp':
      return startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8);
    default:
      return false;
  }
}
