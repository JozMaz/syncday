const API = 'https://api.revenuecat.com/v2';
const FRESH_MS = 5 * 60_000;

/**
 * RevenueCat allows 25 metric reads a minute per project and one admin view
 * makes five, so answers are kept for a few minutes in the isolate.
 */
const recent = new Map<string, { at: number; body: unknown }>();

export async function readMetrics<T>(key: string, path: string): Promise<T | null> {
  const hit = recent.get(path);
  if (hit && Date.now() - hit.at < FRESH_MS) return hit.body as T;

  try {
    const response = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${key}` } });
    if (!response.ok) return null;
    const body = (await response.json()) as T;
    recent.set(path, { at: Date.now(), body });
    return body;
  } catch {
    return null;
  }
}

export function forgetMetrics() {
  recent.clear();
}
