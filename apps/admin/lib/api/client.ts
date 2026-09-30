export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/**
 * Cloudflare Access signs every request in, so there is no token to carry:
 * the API reads who is asking from the Access header the proxy passes on.
 */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init.headers },
  });
  const body = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) throw new ApiError(response.status, body.error ?? response.statusText);
  return body as T;
}

/** Ends the Cloudflare Access session, which is the only sign-in there is. */
export function signOut() {
  window.location.href = '/cdn-cgi/access/logout';
}
