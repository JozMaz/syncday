import { eq } from 'drizzle-orm';
import type { MiddlewareHandler } from 'hono';
import { createDb } from '../db/client';
import { users } from '../db/schema';
import type { AppBindings } from '../lib/env';
import { unauthorized } from '../lib/errors';
import { verifyAccessToken } from './tokens';

const READS = new Set(['GET', 'HEAD', 'OPTIONS']);

export const requireAuth: MiddlewareHandler<AppBindings> = async (c, next) => {
  const header = c.req.header('Authorization');
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw unauthorized('Missing bearer token');

  const claims = await verifyAccessToken(c.env.JWT_SECRET, token);
  if (!claims) throw unauthorized('Invalid or expired token');

  // An access token outlives the account it was issued for by up to fifteen
  // minutes; nothing may be written in a deleted account's name meanwhile.
  if (!READS.has(c.req.method)) {
    const db = createDb(c.env.DATABASE_URL);
    const [user] = await db
      .select({ deletedAt: users.deletedAt })
      .from(users)
      .where(eq(users.id, claims.sub))
      .limit(1);
    if (!user || user.deletedAt) throw unauthorized('This account no longer exists');
  }

  c.set('user', { id: claims.sub });
  await next();
};
