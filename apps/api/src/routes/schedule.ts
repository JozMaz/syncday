import { addDays, expandRules, isLocalDate, type LocalDate } from '@syncday/core';
import { and, inArray, isNull } from 'drizzle-orm';
import { Hono } from 'hono';
import { requireAuth } from '../auth/middleware';
import { createDb } from '../db/client';
import { activities, occurrenceOverrides, scheduleRules } from '../db/schema';
import { asOverride, asRule } from '../lib/asDomain';
import type { AppBindings } from '../lib/env';
import { badRequest } from '../lib/errors';
import { loadMembership } from '../lib/membership';
import { forDevice } from '../sync/tables';
import { ownedFilter, visibilityFilter } from '../sync/visibility';

/**
 * Server-side expansion for clients that do not carry the recurrence engine
 * (future web and iPad surfaces); the mobile app expands locally instead.
 */
export const scheduleRoutes = new Hono<AppBindings>()
  .get('/activities', requireAuth, async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const userId = c.get('user').id;
    const { groupIds } = await loadMembership(db, userId);
    const rows = await db
      .select()
      .from(activities)
      .where(and(ownedFilter('activities', userId, groupIds), isNull(activities.deletedAt)));
    return c.json(rows.map(forDevice));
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
    const { groupIds } = await loadMembership(db, userId);

    const rules = await db
      .select()
      .from(scheduleRules)
      .where(and(ownedFilter('scheduleRules', userId, groupIds), isNull(scheduleRules.deletedAt)));
    const ruleIds = rules.map((rule) => rule.id);
    const overrides = ruleIds.length
      ? await db
          .select()
          .from(occurrenceOverrides)
          .where(
            and(
              visibilityFilter('occurrenceOverrides', userId, groupIds),
              inArray(occurrenceOverrides.ruleId, ruleIds),
              isNull(occurrenceOverrides.deletedAt),
            ),
          )
      : [];

    const occurrences = expandRules(rules.map(asRule), overrides.map(asOverride), {
      from: from as LocalDate,
      to: to as LocalDate,
    });

    return c.json({ from, to, occurrences });
  });
