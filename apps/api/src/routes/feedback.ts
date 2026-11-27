import { newId } from '@syncday/core';
import { and, count, eq, gt } from 'drizzle-orm';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import { requireAuth } from '../auth/middleware';
import { createDb } from '../db/client';
import { FEEDBACK_KINDS, feedback, users } from '../db/schema';
import { inBackground } from '../lib/background';
import type { AppBindings } from '../lib/env';
import { badRequest } from '../lib/errors';
import { mailFeedback } from '../lib/feedbackMail';
import { allow, tooManyRequests } from '../lib/rateLimit';

/** Enough for anyone with something to say; past it, the messages are kept but nobody is mailed. */
export const DAILY_PER_PERSON = 10;
export const DAILY_MAILS = 50;

const detail = z.string().trim().max(64).optional();

const body = z.object({
  kind: z.enum(FEEDBACK_KINDS),
  message: z.string().trim().min(1).max(4000),
  context: z.object({ appVersion: detail, osVersion: detail, device: detail, language: detail }).optional(),
});

const lastDay = () => gt(feedback.createdAt, new Date(Date.now() - 86_400_000));

/**
 * An idea, a problem or anything else, written from the app's Settings. Only a
 * confirmed address may write, so a reply always reaches the person; each one
 * gets a few a day, the same message twice is kept once, and the inbox hears
 * about a capped number a day whatever happens.
 */
export const feedbackRoutes = new Hono<AppBindings>()
  .use('*', requireAuth)

  .post('/', async (c) => {
    const userId = c.get('user').id;
    if (!(await allow(c.env.FEEDBACK_LIMITER, `feedback:${userId}`))) throw tooManyRequests();

    const parsed = body.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) throw badRequest('Write a message first');
    const { kind, message } = parsed.data;

    const db = createDb(c.env.DATABASE_URL);
    const [user] = await db
      .select({
        email: users.email,
        emailVerified: users.emailVerified,
        firstName: users.firstName,
        lastName: users.lastName,
        plan: users.plan,
      })
      .from(users)
      .where(eq(users.id, userId));
    if (!user?.emailVerified) throw new HTTPException(403, { message: 'Confirm your email first' });

    const [[sentToday], [same]] = await Promise.all([
      db.select({ n: count() }).from(feedback).where(and(eq(feedback.userId, userId), lastDay())),
      db
        .select({ id: feedback.id })
        .from(feedback)
        .where(and(eq(feedback.userId, userId), eq(feedback.message, message), lastDay()))
        .limit(1),
    ]);
    if (same) return c.json({ id: same.id }, 201);
    if ((sentToday?.n ?? 0) >= DAILY_PER_PERSON) {
      throw new HTTPException(429, { message: "You've sent a lot today. Try again tomorrow." });
    }

    const context = { ...parsed.data.context, plan: user.plan };
    const id = newId();
    await db.insert(feedback).values({ id, userId, kind, message, context });

    const [mailedToday] = await db.select({ n: count() }).from(feedback).where(lastDay());
    if ((mailedToday?.n ?? 0) <= DAILY_MAILS) {
      const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Someone';
      inBackground(
        c,
        mailFeedback(c.env, { kind, message, context, sender: { email: user.email, name } }).catch(() => undefined),
      );
    }
    return c.json({ id }, 201);
  });
