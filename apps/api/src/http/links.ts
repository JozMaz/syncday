import { Hono } from 'hono';
import { APP_STORE_URL } from '../lib/appStore';
import type { AppBindings } from '../lib/env';

/** The app that may open this host's `/l/*` links instead of the browser. */
const APP_ID = 'N55SYW5XMC.com.josh.Syncday';

export const LINK_KINDS = ['invite', 'reset', 'verify', 'email'] as const;
export type LinkKind = (typeof LINK_KINDS)[number];

/**
 * A universal link: only the app that this host vouches for can receive it, so
 * a reset or invite token cannot be caught by another app claiming a custom
 * scheme. The token rides in the fragment, which browsers never send, so it
 * stays out of request logs even when the link is opened on a computer.
 */
export function appLink(origin: string, kind: LinkKind, token: string): string {
  return `${origin}/l/${kind}#${token}`;
}

const fallbackPage = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Syncday</title>
<style>body{font:17px/1.5 -apple-system,system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1.5rem;color:#12131a}
h1{font-size:1.6rem}a{color:#3a7be0;font-weight:600}@media (prefers-color-scheme:dark){body{background:#000;color:#f5f5f7}}</style>
</head><body><h1>Open this link in Syncday</h1>
<p>This link opens in the Syncday app. Open it on the iPhone where Syncday is installed and signed in.</p>
<p>Don't have Syncday yet? <a href="${APP_STORE_URL}">Get it on the App Store</a>, then open this link again.</p>
</body></html>`;

const pageHeaders = {
  'Content-Type': 'text/html; charset=utf-8',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
};

export const linkRoutes = new Hono<AppBindings>()
  .get('/.well-known/apple-app-site-association', (c) =>
    c.json(
      { applinks: { details: [{ appIDs: [APP_ID], components: [{ '/': '/l/*' }] }] } },
      200,
      { 'Cache-Control': 'public, max-age=3600' },
    ),
  )
  /** Shown only when the app is not there to take the link. */
  .get('/l/:kind', (c) =>
    (LINK_KINDS as readonly string[]).includes(c.req.param('kind'))
      ? c.body(fallbackPage, 200, pageHeaders)
      : c.json({ error: 'Not found' }, 404),
  );
