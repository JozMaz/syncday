import {
  addDays,
  busyFor,
  eachDate,
  expandRules,
  isLocalDate,
  segmentsForDay,
  todayIn,
  type LocalDate,
} from '@syncday/core';
import { and, eq, gte, inArray, isNull, lte, type SQL } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { requireAuth } from '../auth/middleware';
import { createDb, type Database } from '../db/client';
import { groupMembers, occurrenceMarks, occurrenceOverrides, scheduleRules } from '../db/schema';
import { asOverride, asRule } from '../lib/asDomain';
import type { AppBindings } from '../lib/env';
import { badRequest, forbidden } from '../lib/errors';
import { requireMember } from '../lib/groupGuards';
import { requireGroupPro } from '../lib/groupPro';

/**
 * A schedule and the overrides that belong with it. Overrides are matched by
 * scope as well as rule, so one stored under the wrong owner or group can
 * never reshape someone else's day.
 */
async function scheduleOf(db: Database, rulesWhere: SQL | undefined, overridesWhere: SQL | undefined) {
  const rows = await db.select().from(scheduleRules).where(and(rulesWhere, isNull(scheduleRules.deletedAt)));
  const ids = rows.map((rule) => rule.id);
  const overrides = ids.length
    ? await db
        .select()
        .from(occurrenceOverrides)
        .where(
          and(
            overridesWhere,
            inArray(occurrenceOverrides.ruleId, ids),
            isNull(occurrenceOverrides.deletedAt),
          ),
        )
    : [];
  return { rows, rules: rows.map(asRule), overrides: overrides.map(asOverride) };
}

const groupSchedule = (db: Database, groupId: string) =>
  scheduleOf(db, eq(scheduleRules.groupId, groupId), eq(occurrenceOverrides.groupId, groupId));

const personalSchedule = (db: Database, userId: string) =>
  scheduleOf(
    db,
    and(eq(scheduleRules.userId, userId), isNull(scheduleRules.groupId)),
    and(eq(occurrenceOverrides.userId, userId), isNull(occurrenceOverrides.groupId)),
  );

function dayOf(schedule: Awaited<ReturnType<typeof scheduleOf>>, date: LocalDate) {
  return segmentsForDay(expandRules(schedule.rules, schedule.overrides, { from: date, to: date }), date);
}

async function activeMembers(db: Database, groupId: string) {
  return db
    .select({ userId: groupMembers.userId, shareBusy: groupMembers.shareBusy })
    .from(groupMembers)
    .where(and(eq(groupMembers.groupId, groupId), isNull(groupMembers.deletedAt)));
}

const shareBody = z.object({ shareBusy: z.boolean() });

export const teamRoutes = new Hono<AppBindings>()
  .use('*', requireAuth)

  /** Who is busy when on one day. Private plans show only as busy, and only by consent. */
  .get('/:id/availability', async (c) => {
    const date = c.req.query('date');
    if (!isLocalDate(date)) throw badRequest('date must be YYYY-MM-DD');

    const db = createDb(c.env.DATABASE_URL);
    const groupId = c.req.param('id');
    const { group } = await requireMember(db, groupId, c.get('user').id);
    await requireGroupPro(db, group);

    const day = date as LocalDate;
    const members = await activeMembers(db, groupId);
    const groupSegments = dayOf(await groupSchedule(db, groupId), day);

    const result = await Promise.all(
      members.map(async ({ userId, shareBusy }) => {
        const own = shareBusy ? dayOf(await personalSchedule(db, userId), day) : [];
        return { userId, shareBusy, busy: busyFor(userId, groupSegments, own) };
      }),
    );

    return c.json({ date, members: result });
  })

  /** Planned against done per member, for the people who run the group. */
  .get('/:id/progress', async (c) => {
    const from = c.req.query('from');
    const to = c.req.query('to');
    if (!isLocalDate(from) || !isLocalDate(to) || from > to) throw badRequest('from and to must be dates');
    if (addDays(from, 366) < to) throw badRequest('range must not exceed one year');

    const db = createDb(c.env.DATABASE_URL);
    const groupId = c.req.param('id');
    const { group, access } = await requireMember(db, groupId, c.get('user').id);
    if (access.role === 'member') throw forbidden('Only the people who run this group can see its progress');
    await requireGroupPro(db, group);

    const members = await activeMembers(db, groupId);
    const today = todayIn('UTC');
    const until = (to < today ? to : today) as LocalDate;
    const shared = await groupSchedule(db, groupId);
    const occurrences =
      from <= until
        ? expandRules(shared.rules, shared.overrides, { from: from as LocalDate, to: until })
        : [];

    const marks = shared.rules.length
      ? await db
          .select({ userId: occurrenceMarks.userId, outcome: occurrenceMarks.outcome })
          .from(occurrenceMarks)
          .where(
            and(
              inArray(occurrenceMarks.ruleId, shared.rules.map((rule) => rule.id)),
              gte(occurrenceMarks.occurrenceDate, from),
              lte(occurrenceMarks.occurrenceDate, until),
              isNull(occurrenceMarks.deletedAt),
            ),
          )
      : [];

    return c.json({
      from,
      to,
      days: eachDate(from as LocalDate, to as LocalDate).length,
      members: members.map(({ userId }) => ({
        userId,
        planned: occurrences.filter((o) => !o.assigneeId || o.assigneeId === userId).length,
        done: marks.filter((m) => m.userId === userId && m.outcome === 'done').length,
        missed: marks.filter((m) => m.userId === userId && m.outcome === 'skipped').length,
      })),
    });
  })

  .patch('/:id/sharing', async (c) => {
    const body = shareBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('shareBusy must be true or false');

    const db = createDb(c.env.DATABASE_URL);
    const groupId = c.req.param('id');
    const userId = c.get('user').id;
    await requireMember(db, groupId, userId);

    await db
      .update(groupMembers)
      .set({ shareBusy: body.data.shareBusy, updatedAt: new Date() })
      .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));
    return c.json({ shareBusy: body.data.shareBusy });
  });
