import type { Context } from 'hono';

/** The languages the app speaks; anything else is answered in English. */
export const LANGS = ['en', 'cs', 'pl'] as const;
export type Lang = (typeof LANGS)[number];

/**
 * The first supported language in an Accept-Language header, in the order the
 * device prefers them. The app sends the iPhone's languages with every request.
 */
export function langFrom(header: string | null | undefined): Lang {
  for (const part of (header ?? '').split(',')) {
    const code = part.split(';')[0]?.trim().toLowerCase().split('-')[0];
    if (code && (LANGS as readonly string[]).includes(code)) return code as Lang;
  }
  return 'en';
}

export const langOf = (c: Context) => langFrom(c.req.header('Accept-Language'));
