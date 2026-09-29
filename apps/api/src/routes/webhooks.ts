import { eq, inArray } from 'drizzle-orm';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import { createDb } from '../db/client';
import { groups, users } from '../db/schema';
import type { AppBindings } from '../lib/env';
import { fetchEntitlement, secretsMatch } from '../lib/revenuecat';

const eventSchema = z.object({
  event: z.object({
    app_user_id: z.string().optional(),
    transferred_from: z.array(z.string()).optional(),
    transferred_to: z.array(z.string()).optional(),
  }),
});

/** Every account the event touches; a transfer moves the purchase between two. */
function affectedIds(event: z.infer<typeof eventSchema>['event']): string[] {
  const ids = [
    event.app_user_id,
    ...(event.transferred_from ?? []),
    ...(event.transferred_to ?? []),
  ].filter((id): id is string => Boolean(id) && !id!.startsWith('$RCAnonymousID'));
  return [...new Set(ids)];
}

export const webhookRoutes = new Hono<AppBindings>().post('/revenuecat', async (c) => {
  const { REVENUECAT_WEBHOOK_AUTH: auth, REVENUECAT_SECRET_KEY: secret } = c.env;
  if (!auth || !secret) throw new HTTPException(503, { message: 'Purchases are not configured' });
  if (!secretsMatch(c.req.header('Authorization'), auth)) {
    throw new HTTPException(401, { message: 'Bad webhook credentials' });
  }

  const body = eventSchema.safeParse(await c.req.json().catch(() => null));
  if (!body.success) throw new HTTPException(400, { message: 'Unexpected webhook payload' });

  const db = createDb(c.env.DATABASE_URL);
  const ids = affectedIds(body.data.event);
  const known = ids.length
    ? await db.select({ id: users.id }).from(users).where(inArray(users.id, ids))
    : [];

  for (const { id } of known) {
    const entitlement = await fetchEntitlement(secret, id);
    await db
      .update(users)
      .set({ plan: entitlement.plan, planExpiresAt: entitlement.expiresAt, updatedAt: new Date() })
      .where(eq(users.id, id));
    // Touched so members pull the group again and learn the owner's new plan.
    await db.update(groups).set({ updatedAt: new Date() }).where(eq(groups.ownerId, id));
  }

  // RevenueCat retries anything but a 200, so an unknown account is acknowledged too.
  return c.json({ updated: known.length });
});
