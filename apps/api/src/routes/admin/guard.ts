import { and, eq, sql } from 'drizzle-orm';
import type { MiddlewareHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { createDb } from '../../db/client';
import { users } from '../../db/schema';
import { accessEmail } from '../../lib/cloudflareAccess';
import type { AppBindings, Env } from '../../lib/env';
import { forbidden } from '../../lib/errors';
import { effectivePlan } from '../../lib/planSync';

/** Locally, with Access switched off, the admin is whoever `ACCESS_DEV_EMAIL` names. */
async function verifiedEmail(env: Env, token: string | undefined): Promise<string | null> {
  const { ACCESS_TEAM_DOMAIN: team, ACCESS_AUD: audience, ACCESS_DEV_BYPASS: bypass } = env;
  if (bypass === '1' && !audience) return env.ACCESS_DEV_EMAIL ?? null;
  if (!team || !audience) throw new HTTPException(503, { message: 'Admin is not configured' });
  return accessEmail(token, team, audience);
}

/**
 * Cloudflare Access is the sign-in: it has already checked the email with a
 * one-time code, and its signed token says which. That email must belong to an
 * account with the admin role, read from the database on every request.
 * Without Access configured the admin API stays shut rather than open.
 */
export const requireAdmin: MiddlewareHandler<AppBindings> = async (c, next) => {
  const email = await verifiedEmail(c.env, c.req.header('Cf-Access-Jwt-Assertion'));
  if (!email) throw forbidden('Access required');

  const db = createDb(c.env.DATABASE_URL);
  const [admin] = await db
    .select()
    .from(users)
    .where(and(eq(sql`lower(${users.email})`, email.toLowerCase()), eq(users.role, 'admin')))
    .limit(1);
  if (!admin) throw forbidden('Admins only');

  c.set('user', { id: admin.id, plan: effectivePlan(admin) });
  await next();
};
