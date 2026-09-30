interface Env {
  API: Fetcher;
}

/** Only the admin API is passed through; the rest of the API stays with the app. */
const ALLOWED = [/^admin(\/|$)/];

/**
 * Forwards `/api/*` to the API's `/v1/*`. Cloudflare Access has already let the
 * request in and stamped `Cf-Access-Jwt-Assertion` on it, which the API checks
 * again, so a request that skipped Access gets nowhere.
 */
export const onRequest: PagesFunction<Env> = async ({ request, env, params }) => {
  const path = ([] as string[]).concat(params.path ?? []).join('/');
  if (!ALLOWED.some((pattern) => pattern.test(path))) {
    return new Response('Not found', { status: 404 });
  }

  const url = new URL(request.url);
  const headers = new Headers(request.headers);
  headers.delete('Cookie');
  headers.delete('Authorization');

  return env.API.fetch(`https://api.internal/v1/${path}${url.search}`, {
    method: request.method,
    headers,
    body: request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.arrayBuffer(),
  });
};
