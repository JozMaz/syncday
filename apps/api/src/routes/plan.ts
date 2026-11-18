import { and, eq, isNull } from 'drizzle-orm';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { requireAuth } from '../auth/middleware';
import { createDb } from '../db/client';
import { users } from '../db/schema';
import type { AppBindings } from '../lib/env';
import { notFound } from '../lib/errors';
import { syncPlanFromRevenueCat } from '../lib/planSync';
import { allow, tooManyRequests } from '../lib/rateLimit';
import { toAccount } from './auth';

/**
 * Asked by the app right after a purchase, restore or redeemed code, so the
 * account and its groups carry the new plan at once instead of waiting for
 * RevenueCat's webhook.
 */
export const planRoutes = new Hono<AppBindings>()
  .use('*', requireAuth)

  .post('/plan/sync', async (c) => {
    const secret = c.env.REVENUECAT_SECRET_KEY;
    if (!secret) throw new HTTPException(503, { message: 'Purchases are not configured' });
    const userId = c.get('user').id;
    if (!(await allow(c.env.PLAN_LIMITER, `plan:${userId}`))) throw tooManyRequests();

    const db = createDb(c.env.DATABASE_URL);
    const [user] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.id, userId), isNull(users.deletedAt)))
      .limit(1);
    if (!user) throw notFound('User not found');

    try {
      await syncPlanFromRevenueCat(db, secret, userId);
    } catch {
      throw new HTTPException(502, { message: 'The App Store could not be reached. Try again in a moment.' });
    }

    const [updated] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!updated) throw notFound('User not found');
    return c.json(toAccount(updated));
  });
