import type { Context } from 'hono';

/**
 * Lets work outlive the response on Workers. Outside one (tests, or a caller
 * that passes no execution context) Hono throws on access, so the promise is
 * simply left running; it catches its own errors.
 */
export function inBackground(c: Context, work: Promise<unknown>): void {
  try {
    c.executionCtx.waitUntil(work);
  } catch {
    void work;
  }
}
