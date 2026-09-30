import { readTokens, writeTokens, type Tokens } from './session';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function send(path: string, init: RequestInit, token?: string) {
  return fetch(`/api${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
}

async function parse<T>(response: Response): Promise<T> {
  const body = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) throw new ApiError(response.status, body.error ?? response.statusText);
  return body as T;
}

let refreshing: Promise<Tokens | null> | null = null;

/** One refresh at a time: the server revokes a whole session family on reuse. */
function refresh(): Promise<Tokens | null> {
  const tokens = readTokens();
  if (!tokens) return Promise.resolve(null);
  refreshing ??= send('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken: tokens.refreshToken }),
  })
    .then((response) => (response.ok ? parse<Tokens>(response) : null))
    .then((next) => {
      writeTokens(next);
      return next;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

/** An authed call that renews an expired access token once and tries again. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response = await send(path, init, readTokens()?.accessToken);
  if (response.status === 401) {
    const renewed = await refresh();
    if (!renewed) throw new ApiError(401, 'Signed out');
    response = await send(path, init, renewed.accessToken);
  }
  return parse<T>(response);
}

export async function signIn(email: string, password: string) {
  const response = await send('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password, deviceId: 'admin-web' }),
  });
  const tokens = await parse<Tokens>(response);
  writeTokens({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });
}

export async function signOut() {
  const tokens = readTokens();
  writeTokens(null);
  if (tokens) {
    await send('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    }).catch(() => undefined);
  }
}
