export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

const KEY = 'dayo-admin.tokens';

/** Per tab, gone when the tab closes: an admin session should not outlive the visit. */
export function readTokens(): Tokens | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Tokens) : null;
  } catch {
    return null;
  }
}

export function writeTokens(tokens: Tokens | null) {
  try {
    if (tokens) sessionStorage.setItem(KEY, JSON.stringify(tokens));
    else sessionStorage.removeItem(KEY);
  } catch {
    // Storage blocked: the session lives only as long as this page.
  }
  window.dispatchEvent(new Event('dayo-admin.session'));
}
