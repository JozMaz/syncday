import { describe, expect, it } from 'vitest';
import { parseImagePayload } from '../lib/imagePayload';

const encode = (text: string) => Buffer.from(text, 'binary').toString('base64');
const JPEG = '\xff\xd8\xff\xe0hello';
const PNG = '\x89PNG\r\n\x1a\nhello';

describe('parseImagePayload', () => {
  it('decodes a supported image', () => {
    const result = parseImagePayload('image/jpeg', encode(JPEG));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.contentType).toBe('image/jpeg');
      expect(Buffer.from(result.bytes).toString('binary')).toBe(JPEG);
    }
  });

  it('accepts the charset suffix a client may append', () => {
    expect(parseImagePayload('image/png; charset=binary', encode(PNG)).ok).toBe(true);
  });

  it('is not fussy about case', () => {
    expect(parseImagePayload('IMAGE/JPEG', encode(JPEG)).ok).toBe(true);
  });

  it('tolerates whitespace a JSON round trip introduces', () => {
    const padded = `${encode(JPEG).slice(0, 4)}\n ${encode(JPEG).slice(4)}`;
    const result = parseImagePayload('image/jpeg', padded);
    expect(result.ok).toBe(true);
  });

  it('refuses bytes that are not the image type they claim to be', () => {
    expect(parseImagePayload('image/png', encode(JPEG))).toMatchObject({ ok: false });
    expect(parseImagePayload('image/jpeg', encode('<html><script>alert(1)</script>'))).toMatchObject({ ok: false });
  });

  it('refuses an oversized upload before decoding it', () => {
    expect(parseImagePayload('image/jpeg', 'A'.repeat(4_000_000))).toMatchObject({ ok: false });
  });

  it('refuses a format that is not an image', () => {
    const result = parseImagePayload('application/pdf', encode('x'));
    expect(result).toMatchObject({ ok: false });
    if (!result.ok) expect(result.reason).toContain('application/pdf');
  });

  it('says which type it got, since a blank one is the usual cause', () => {
    const result = parseImagePayload('', encode('x'));
    expect(result).toMatchObject({ ok: false });
    if (!result.ok) expect(result.reason).toContain('That is not a supported');
  });

  it('refuses an empty image', () => {
    expect(parseImagePayload('image/jpeg', '')).toMatchObject({ ok: false });
    expect(parseImagePayload('image/jpeg', '   ')).toMatchObject({ ok: false });
  });

  it('refuses one that is too large', () => {
    const result = parseImagePayload('image/jpeg', encode('x'.repeat(20)), 10);
    expect(result).toMatchObject({ ok: false });
    if (!result.ok) expect(result.reason).toContain('too large');
  });

  it('refuses something that is not base64 at all', () => {
    expect(parseImagePayload('image/jpeg', '!!!!')).toMatchObject({ ok: false });
  });

  it('refuses a missing body without throwing', () => {
    expect(parseImagePayload(undefined, undefined)).toMatchObject({ ok: false });
    expect(parseImagePayload('image/jpeg', null)).toMatchObject({ ok: false });
  });
});
