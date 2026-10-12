import { eq } from 'drizzle-orm';
import type { MiddlewareHandler } from 'hono';
import { createDb } from '../db/client';
import { users } from '../db/schema';
import type { AppBindings } from './env';
import { unauthorized } from './errors';

/** An access token outlives account deletion by minutes; groups must not be touched in that gap. */
export const requireLiveAccount: MiddlewareHandler<AppBindings> = async (c, next) => {
  const [user] = await createDb(c.env.DATABASE_URL)
    .select({ deletedAt: users.deletedAt })
    .from(users)
    .where(eq(users.id, c.get('user').id))
    .limit(1);
  if (!user || user.deletedAt) throw unauthorized('This account has been deleted');
  await next();
};
