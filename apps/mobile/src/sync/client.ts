import { API_URL } from './config';
import { t } from '@/i18n';
import { ApiError, OfflineError, sessionIsGone } from './errors';
import { clearAccount } from './session';
import { clearTokens, readTokens, writeTokens } from './tokens';

async function parse(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function raise(response: Response): Promise<never> {
  const body = (await parse(response).catch(() => null)) as
    | { error?: string; fields?: Record<string, string>; code?: string }
    | null;
  // A crash on the server says nothing useful to the person; a refusal does.
  const message =
    response.status >= 500 ? t('errors.server') : (body?.error ?? t('errors.generic'));
  throw new ApiError(response.status, message, body?.fields, body?.code);
}

export async function request<T>(
  path: string,
  init: RequestInit = {},
  token?: string,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch (cause) {
    throw new OfflineError(t('errors.offline'), cause);
  }

  if (!response.ok) await raise(response);
  return (await parse(response)) as T;
}

let refreshing: Promise<string | null> | null = null;

/** A single in-flight refresh is shared, so parallel calls cannot rotate twice. */
async function refreshAccessToken(): Promise<string | null> {
  refreshing ??= (async () => {
    try {
      const tokens = await readTokens();
      if (!tokens) return null;

      const next = await request<{ accessToken: string; refreshToken: string }>(
        '/v1/auth/refresh',
        { method: 'POST', body: JSON.stringify({ refreshToken: tokens.refreshToken }) },
      );
      await writeTokens(next);
      return next.accessToken;
    } catch (error) {
      // Only a refusal ends it. Anything else and we simply could not ask.
      if (sessionIsGone(error)) {
        await clearTokens();
        await clearAccount();
      }
      return null;
    } finally {
      refreshing = null;
    }
  })();

  return refreshing;
}

/** Performs an authenticated call, retrying once after a token refresh. */
export async function authedRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const tokens = await readTokens();
  if (!tokens) throw new ApiError(401, 'Not signed in');

  try {
    return await request<T>(path, init, tokens.accessToken);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;

    const accessToken = await refreshAccessToken();
    if (!accessToken) throw new ApiError(401, 'Session expired');
    return request<T>(path, init, accessToken);
  }
}

export { ApiError } from './errors';
