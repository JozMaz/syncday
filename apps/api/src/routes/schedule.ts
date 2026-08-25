import { addDays, expandRules, isLocalDate, type LocalDate } from '@scheduler/core';
import { and, eq, isNull } from 'drizzle-orm';
import { Hono } from 'hono';
import { requireAuth } from '../auth/middleware';
import { createDb } from '../db/client';
import { activities, occurrenceOverrides, scheduleRules } from '../db/schema';
import type { AppBindings } from '../lib/env';
import { badRequest } from '../lib/errors';

const toIso = (value: Date | null) => value?.toISOString() ?? null;

/**
 * Server-side expansion for clients that do not carry the recurrence engine
 * (future web and iPad surfaces); the mobile app expands locally instead.
 */
export const scheduleRoutes = new Hono<AppBindings>()
  .get('/activities', requireAuth, async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const rows = await db
      .select()
      .from(activities)
      .where(and(eq(activities.userId, c.get('user').id), isNull(activities.deletedAt)));
    return c.json(rows);
  })

  .get('/schedule', requireAuth, async (c) => {
    const from = c.req.query('from');
    const to = c.req.query('to');
    if (!isLocalDate(from) || !isLocalDate(to)) {
      throw badRequest('from and to must be YYYY-MM-DD dates');
    }
    if (from > to) throw badRequest('from must not be after to');
    if (addDays(from, 366) < to) throw badRequest('range must not exceed one year');

    const db = createDb(c.env.DATABASE_URL);
    const userId = c.get('user').id;

    const [rules, overrides] = await Promise.all([
      db
        .select()
        .from(scheduleRules)
        .where(and(eq(scheduleRules.userId, userId), isNull(scheduleRules.deletedAt))),
      db
        .select()
        .from(occurrenceOverrides)
        .where(
          and(eq(occurrenceOverrides.userId, userId), isNull(occurrenceOverrides.deletedAt)),
        ),
    ]);

    const occurrences = expandRules(
      rules.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        deletedAt: toIso(row.deletedAt),
      })),
      overrides.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        deletedAt: toIso(row.deletedAt),
      })),
      { from: from as LocalDate, to: to as LocalDate },
    );

    return c.json({ from, to, occurrences });
  });
