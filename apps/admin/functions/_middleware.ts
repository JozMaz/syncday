/** The one address Cloudflare Access guards. */
const HOME = 'admin.getsyncday.com';
const LOCAL = new Set(['localhost', '127.0.0.1']);

/**
 * The project also answers on `dayo-admin-byy.pages.dev` and on each deployment's
 * own `<hash>.dayo-admin-byy.pages.dev`. Anything that arrives there is sent to
 * the guarded address instead, so the admin only ever opens behind Access.
 */
export const onRequest: PagesFunction = async ({ request, next }) => {
  const url = new URL(request.url);
  if (url.hostname === HOME || LOCAL.has(url.hostname)) return next();

  url.hostname = HOME;
  url.port = '';
  return Response.redirect(url.toString(), 308);
};
