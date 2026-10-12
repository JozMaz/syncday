/** The one address Cloudflare Access guards. */
const HOME = 'dayo-admin-byy.pages.dev';
const LOCAL = new Set(['localhost', '127.0.0.1']);

/**
 * Every deployment also answers on its own `<hash>.dayo-admin-byy.pages.dev`
 * address, which Access does not cover. Anything that arrives there is sent to
 * the guarded address instead, so the admin only ever opens behind Access.
 */
export const onRequest: PagesFunction = async ({ request, next }) => {
  const url = new URL(request.url);
  if (url.hostname === HOME || LOCAL.has(url.hostname)) return next();

  url.hostname = HOME;
  url.port = '';
  return Response.redirect(url.toString(), 308);
};
