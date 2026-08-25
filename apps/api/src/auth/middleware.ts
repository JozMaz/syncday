import type { MiddlewareHandler } from 'hono';
import type { AppBindings } from '../lib/env';
import { unauthorized } from '../lib/errors';
import { verifyAccessToken } from './tokens';

export const requireAuth: MiddlewareHandler<AppBindings> = async (c, next) => {
  const header = c.req.header('Authorization');
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw unauthorized('Missing bearer token');

  const claims = await verifyAccessToken(c.env.JWT_SECRET, token);
  if (!claims) throw unauthorized('Invalid or expired token');

  c.set('user', { id: claims.sub, plan: claims.plan });
  await next();
};
