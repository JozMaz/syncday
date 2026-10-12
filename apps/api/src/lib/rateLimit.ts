import type { Context, MiddlewareHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { AppBindings, Env } from './env';

type LimiterOf = (env: Env) => RateLimit | undefined;

export const clientIp = (c: Context) => c.req.header('CF-Connecting-IP') ?? 'unknown';

export const tooManyRequests = () =>
  new HTTPException(429, { message: 'Too many attempts. Wait a minute and try again.' });

/** True when the key is still within its limit. Without a binding (tests, local runs) nothing is limited. */
export async function allow(limiter: RateLimit | undefined, key: string): Promise<boolean> {
  if (!limiter) return true;
  return (await limiter.limit({ key })).success;
}

/** Per client address, so one source cannot hammer an endpoint for everybody. */
export function limitByIp(limiterOf: LimiterOf, scope: string): MiddlewareHandler<AppBindings> {
  return async (c, next) => {
    if (!(await allow(limiterOf(c.env), `${scope}:${clientIp(c)}`))) throw tooManyRequests();
    await next();
  };
}
