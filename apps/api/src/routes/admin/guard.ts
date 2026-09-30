import { eq } from 'drizzle-orm';
import type { MiddlewareHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { createDb } from '../../db/client';
import { users } from '../../db/schema';
import { verifyAccessJwt } from '../../lib/cloudflareAccess';
import type { AppBindings } from '../../lib/env';
import { forbidden } from '../../lib/errors';

/**
 * The first lock: only a request that came through Cloudflare Access gets in.
 * Without Access configured the admin API stays shut rather than open.
 */
export const requireAccess: MiddlewareHandler<AppBindings> = async (c, next) => {
  const { ACCESS_TEAM_DOMAIN: team, ACCESS_AUD: audience, ACCESS_DEV_BYPASS: bypass } = c.env;
  if (bypass === '1' && !audience) return next();
  if (!team || !audience) throw new HTTPException(503, { message: 'Admin is not configured' });

  const token = c.req.header('Cf-Access-Jwt-Assertion');
  if (!token || !(await verifyAccessJwt(token, team, audience))) throw forbidden('Access required');
  await next();
};

/** The second lock: the signed-in account must be an admin, read from the database each time. */
export const requireAdmin: MiddlewareHandler<AppBindings> = async (c, next) => {
  const db = createDb(c.env.DATABASE_URL);
  const [row] = await db
    .select({ role: users.role })
    .from(users)
    .where(eq(users.id, c.get('user').id))
    .limit(1);
  if (row?.role !== 'admin') throw forbidden('Admins only');
  await next();
};
