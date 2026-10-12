import { newId } from '@syncday/core';
import { and, desc, eq, notInArray } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { requireAuth } from '../auth/middleware';
import { createDb } from '../db/client';
import { pushTokens } from '../db/schema';
import type { AppBindings } from '../lib/env';
import { badRequest } from '../lib/errors';

/** An APNs device token as hex. Apple says not to assume a length, only an upper bound. */
const deviceToken = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[0-9a-f]{64,200}$/);

const putBody = z.object({ token: deviceToken, platform: z.enum(['ios']) });

/** Nobody has more phones than this; older registrations beyond it are dropped. */
const MAX_TOKENS_PER_USER = 10;
const deleteBody = z.object({ token: deviceToken });

export const pushTokenRoutes = new Hono<AppBindings>()
  .use('*', requireAuth)

  .put('/push-token', async (c) => {
    const body = putBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('Invalid push token');

    const db = createDb(c.env.DATABASE_URL);
    const userId = c.get('user').id;
    const now = new Date();

    // The token belongs to the device, so a phone that changed hands takes its
    // token to whoever signed in last; the previous account stops hearing on it.
    await db
      .insert(pushTokens)
      .values({ id: newId(), userId, token: body.data.token, platform: body.data.platform })
      .onConflictDoUpdate({
        target: pushTokens.token,
        set: { userId, platform: body.data.platform, updatedAt: now },
      });

    const keep = db
      .select({ id: pushTokens.id })
      .from(pushTokens)
      .where(eq(pushTokens.userId, userId))
      .orderBy(desc(pushTokens.updatedAt))
      .limit(MAX_TOKENS_PER_USER);
    await db.delete(pushTokens).where(and(eq(pushTokens.userId, userId), notInArray(pushTokens.id, keep)));

    return c.body(null, 204);
  })

  /** Called on sign-out; only the caller's own token can be dropped. */
  .delete('/push-token', async (c) => {
    const body = deleteBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('Invalid push token');

    const db = createDb(c.env.DATABASE_URL);
    await db
      .delete(pushTokens)
      .where(
        and(eq(pushTokens.token, body.data.token), eq(pushTokens.userId, c.get('user').id)),
      );

    return c.body(null, 204);
  });
