import type { Context } from 'hono';

/**
 * Lets work outlive the response on Workers, and says whether it could.
 * Outside one (tests, or a caller that passes no execution context) Hono
 * throws on access, so the promise is simply left running; it catches its own
 * errors, and a caller that needs it done can await it instead.
 */
export function inBackground(c: Context, work: Promise<unknown>): boolean {
  try {
    c.executionCtx.waitUntil(work);
    return true;
  } catch {
    void work;
    return false;
  }
}
