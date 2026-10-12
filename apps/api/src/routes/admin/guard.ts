import { and, eq, sql } from 'drizzle-orm';
import type { MiddlewareHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { createDb } from '../../db/client';
import { users } from '../../db/schema';
import { accessEmail } from '../../lib/cloudflareAccess';
import type { AppBindings, Env } from '../../lib/env';
import { forbidden } from '../../lib/errors';
import { effectivePlan } from '../../lib/planSync';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

/**
 * The bypass is honoured only on a machine's own loopback and only while no
 * Access audience is set, so a stray `ACCESS_DEV_BYPASS` in production leaves
 * the admin shut instead of open.
 */
function devBypass(env: Env, url: string): boolean {
  return env.ACCESS_DEV_BYPASS === '1' && !env.ACCESS_AUD && LOCAL_HOSTS.has(new URL(url).hostname);
}

/** Locally, with Access switched off, the admin is whoever `ACCESS_DEV_EMAIL` names. */
async function verifiedEmail(env: Env, url: string, token: string | undefined): Promise<string | null> {
  if (devBypass(env, url)) return env.ACCESS_DEV_EMAIL ?? null;
  const { ACCESS_TEAM_DOMAIN: team, ACCESS_AUD: audience } = env;
  if (!team || !audience) throw new HTTPException(503, { message: 'Admin is not configured' });
  return accessEmail(token, team, audience);
}

/**
 * A cross-site form can only send text/plain, form-encoded or multipart bodies
 * without a preflight, and Hono parses JSON whatever the header says. Insisting
 * on JSON for every write keeps such a form from riding the Access cookie.
 */
function isJsonWrite(method: string, contentType: string | undefined): boolean {
  if (method === 'GET' || method === 'HEAD') return true;
  return contentType?.split(';')[0]?.trim().toLowerCase() === 'application/json';
}

/**
 * Cloudflare Access is the sign-in: it has already checked the email with a
 * one-time code, and its signed token says which. That email must belong to an
 * account with the admin role, read from the database on every request.
 * Without Access configured the admin API stays shut rather than open.
 */
export const requireAdmin: MiddlewareHandler<AppBindings> = async (c, next) => {
  if (!isJsonWrite(c.req.method, c.req.header('Content-Type'))) {
    throw new HTTPException(415, { message: 'Send JSON' });
  }

  const email = await verifiedEmail(c.env, c.req.url, c.req.header('Cf-Access-Jwt-Assertion'));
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
