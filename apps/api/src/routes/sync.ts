import { canMoveShared, canWriteEvents } from '@scheduler/core';
import { and, asc, eq, gt, inArray, isNull, lt, or, type SQL } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { requireAuth } from '../auth/middleware';
import { createDb, type Database } from '../db/client';
import { markSeen } from '../lib/lastSeen';
import {
  activities,
  checklistItems,
  eventResponses,
  focusSessions,
  groupMembers,
  groupNotes,
  groups,
  habitLogs,
  habits,
  occurrenceMarks,
  occurrenceOverrides,
  reminders,
  scheduleRules,
  userSettings,
  users,
} from '../db/schema';
import { inBackground } from '../lib/background';
import type { AppBindings } from '../lib/env';
import { badRequest } from '../lib/errors';
import { withOwnerPlans } from '../lib/groupLimits';
import { PULL_PAGE_SIZE, cutPage } from '../lib/pageCursor';
import { loadMembership, type Membership } from '../lib/membership';
import { toProfile } from '../lib/profile';
import { notifyNewShared, type NewSharedRows } from '../lib/syncNotices';

/** Tables whose rows can belong to a group and are therefore shared. */
const SHARED_TABLES = {
  activities,
  scheduleRules,
  occurrenceOverrides,
  checklistItems,
  habits,
  habitLogs,
  eventResponses,
  groupNotes,
} as const;

/** Tables that stay private to one account, reminders above all: a shared event
 * still notifies each member on their own schedule. */
const PRIVATE_TABLES = {
  reminders,
  userSettings,
  occurrenceMarks,
  focusSessions,
} as const;

const TABLES = { ...SHARED_TABLES, ...PRIVATE_TABLES };

type TableName = keyof typeof TABLES;
type SharedTableName = keyof typeof SHARED_TABLES;

const TABLE_NAMES = Object.keys(TABLES) as TableName[];
const SHARED_NAMES = Object.keys(SHARED_TABLES) as SharedTableName[];

const isShared = (name: TableName): name is SharedTableName =>
  (SHARED_NAMES as string[]).includes(name);

const changeSchema = z.record(z.string(), z.array(z.record(z.string(), z.unknown())));
const pushBody = z.object({ changes: changeSchema, clientId: z.string().optional() });

/**
 * What the caller may see: their own personal rows, plus everything belonging
 * to a group they are in. A row they authored inside a group they have since
 * left is deliberately excluded — it belongs to the group, not to them.
 */
function visibilityFilter(name: TableName, userId: string, groupIds: string[]): SQL | undefined {
  const table = TABLES[name];
  if (!isShared(name)) return eq(table.userId, userId);

  const shared = SHARED_TABLES[name];
  const own = and(isNull(shared.groupId), eq(shared.userId, userId));
  return groupIds.length > 0 ? or(own, inArray(shared.groupId, groupIds)) : own;
}

async function pullTable(
  db: Database,
  name: TableName,
  userId: string,
  groupIds: string[],
  since: Date,
) {
  const table = TABLES[name];
  const rows = await db
    .select()
    .from(table)
    .where(and(visibilityFilter(name, userId, groupIds), gt(table.updatedAt, since)))
    .orderBy(asc(table.updatedAt), asc(table.id))
    .limit(PULL_PAGE_SIZE + 1);
  return cutPage(rows);
}

/** The earliest point any truncated table has to resume from, or null when all fit. */
function resumePoint(pages: { resumeAfter: Date | null }[]): Date | null {
  const points = pages.map((page) => page.resumeAfter).filter((at): at is Date => at !== null);
  if (points.length === 0) return null;
  return new Date(Math.min(...points.map((at) => at.getTime())));
}

const TIMESTAMP_COLUMNS = ['createdAt', 'updatedAt', 'deletedAt'] as const;

/** JSON carries timestamps as strings; the driver needs real Date instances. */
function coerceTimestamps(row: Record<string, unknown>): Record<string, unknown> {
  const out = { ...row };
  for (const column of TIMESTAMP_COLUMNS) {
    const value = out[column];
    if (typeof value === 'string') out[column] = new Date(value);
    else if (value == null) out[column] = column === 'deletedAt' ? null : new Date();
  }
  return out;
}

interface Existing {
  userId: string;
  groupId: string | null;
  authorId: string | null;
}

async function loadExisting(
  db: Database,
  name: TableName,
  ids: string[],
): Promise<Map<string, Existing>> {
  if (ids.length === 0) return new Map();
  const table = TABLES[name];

  if (!isShared(name)) {
    const rows = await db
      .select({ id: table.id, userId: table.userId })
      .from(table)
      .where(inArray(table.id, ids));
    return new Map(rows.map((row) => [row.id, { ...row, groupId: null, authorId: null }]));
  }

  const shared = SHARED_TABLES[name];
  const rows = await db
    .select({
      id: shared.id,
      userId: shared.userId,
      groupId: shared.groupId,
      authorId: shared.authorId,
    })
    .from(shared)
    .where(inArray(shared.id, ids));

  return new Map(rows.map(({ id, ...rest }) => [id, rest]));
}

/**
 * Decides what a row is allowed to become, or null to reject it. Ownership,
 * authorship and — for an existing row — the account that created it are set
 * here rather than taken from the client, so a device cannot claim someone
 * else's row by guessing its id.
 */
function authorize(
  name: TableName,
  row: Record<string, unknown>,
  existing: Existing | undefined,
  userId: string,
  membership: Membership,
): Record<string, unknown> | null {
  if (!isShared(name)) {
    if (existing && existing.userId !== userId) return null;
    return { ...row, userId };
  }

  const target = typeof row.groupId === 'string' ? row.groupId : null;

  if (!existing) {
    if (target && !canWriteEvents(membership.lookup(target))) return null;
    return { ...row, userId, authorId: userId, groupId: target };
  }

  const current = { groupId: existing.groupId, authorId: existing.authorId };
  if (!canMoveShared(current, target, userId, membership.lookup)) return null;

  // The original owner and author survive an edit by anyone else, so a card can
  // always say who added it.
  return { ...row, userId: existing.userId, authorId: existing.authorId, groupId: target };
}

interface HabitTarget {
  groupId: string | null;
  assigneeId: string | null;
}

async function loadHabitTargets(db: Database, rows: Record<string, unknown>[]) {
  const ids = [...new Set(rows.map((row) => row.habitId).filter((id): id is string => typeof id === 'string'))];
  if (ids.length === 0) return new Map<string, HabitTarget>();
  const found = await db
    .select({ id: habits.id, groupId: habits.groupId, assigneeId: habits.assigneeId })
    .from(habits)
    .where(inArray(habits.id, ids));
  return new Map(found.map(({ id, ...target }) => [id, target]));
}

/**
 * An answer is the member's own: anyone in the group may give one, even where
 * only editors may add events, and nobody may answer for someone else.
 */
function authorizeAnswer(
  row: Record<string, unknown>,
  existing: Existing | undefined,
  userId: string,
  membership: Membership,
): Record<string, unknown> | null {
  if (existing && existing.userId !== userId) return null;
  const groupId = typeof row.groupId === 'string' ? row.groupId : null;
  if (groupId && !membership.lookup(groupId)) return null;
  return { ...row, userId, authorId: userId, groupId };
}

/**
 * A log follows its habit into the group, whatever the device claims. Any
 * member may log, even where only editors may add events, but only against a
 * goal meant for them; and only its author can take a log back.
 */
function authorizeLog(
  row: Record<string, unknown>,
  existing: Existing | undefined,
  userId: string,
  membership: Membership,
  habit: HabitTarget | undefined,
): Record<string, unknown> | null {
  if (existing && existing.userId !== userId) return null;
  const groupId = habit?.groupId ?? null;
  const stamped = { ...row, userId, authorId: userId, groupId };
  if (!groupId) return stamped;
  if (!membership.lookup(groupId)) return null;
  if (habit?.assigneeId && habit.assigneeId !== userId) return null;
  return stamped;
}

interface PushOutcome {
  applied: number;
  /** Ids the caller was not allowed to write, so it can stop resending them. */
  rejected: string[];
  /** Rows that did not exist before and now live in a group. */
  created: Record<string, unknown>[];
}

/**
 * Last-write-wins per row: an incoming row only lands if its `updatedAt` is
 * newer than what the server already holds.
 */
async function pushTable(
  db: Database,
  name: TableName,
  userId: string,
  membership: Membership,
  rows: Record<string, unknown>[],
): Promise<PushOutcome> {
  const table = TABLES[name];
  const ids = rows.map((row) => row.id).filter((id): id is string => typeof id === 'string');
  const existing = await loadExisting(db, name, ids);
  const habitTargets = name === 'habitLogs' ? await loadHabitTargets(db, rows) : null;

  let applied = 0;
  const rejected: string[] = [];
  const created: Record<string, unknown>[] = [];

  for (const row of rows) {
    const id = row.id;
    if (typeof id !== 'string') continue;

    const authorized = habitTargets
      ? authorizeLog(row, existing.get(id), userId, membership, habitTargets.get(row.habitId as string))
      : name === 'eventResponses'
        ? authorizeAnswer(row, existing.get(id), userId, membership)
        : authorize(name, row, existing.get(id), userId, membership);
    if (!authorized) {
      rejected.push(id);
      continue;
    }

    const values = coerceTimestamps(authorized);
    delete values.syncStatus;

    await db
      .insert(table)
      .values(values as never)
      .onConflictDoUpdate({
        target: table.id,
        set: values as never,
        where: lt(table.updatedAt, values.updatedAt as Date),
      });
    applied += 1;
    if (!existing.has(id) && values.groupId && !values.deletedAt) created.push(values);
  }

  return { applied, rejected, created };
}

/** Groups, membership and the people in them: pulled down, never pushed back. */
async function pullGroupContext(db: Database, userId: string, groupIds: string[], since: Date) {
  if (groupIds.length === 0) {
    const mine = await db
      .select()
      .from(groupMembers)
      .where(and(eq(groupMembers.userId, userId), gt(groupMembers.updatedAt, since)));
    return { groups: [], groupMembers: mine, profiles: [] };
  }

  const [groupRows, memberRows] = await Promise.all([
    db
      .select()
      .from(groups)
      .where(and(inArray(groups.id, groupIds), gt(groups.updatedAt, since))),
    db
      .select()
      .from(groupMembers)
      .where(
        and(
          or(inArray(groupMembers.groupId, groupIds), eq(groupMembers.userId, userId)),
          gt(groupMembers.updatedAt, since),
        ),
      ),
  ]);

  const peers = await db
    .selectDistinct({ userId: groupMembers.userId })
    .from(groupMembers)
    .where(and(inArray(groupMembers.groupId, groupIds), isNull(groupMembers.deletedAt)));

  const peerIds = Array.from(new Set([...peers.map((row) => row.userId), userId]));
  const profileRows = await db
    .select()
    .from(users)
    .where(and(inArray(users.id, peerIds), gt(users.updatedAt, since)));

  return {
    groups: await withOwnerPlans(db, groupRows),
    groupMembers: memberRows,
    profiles: profileRows.map(toProfile),
  };
}

export const syncRoutes = new Hono<AppBindings>()
  .use('*', requireAuth)

  .get('/pull', async (c) => {
    const sinceParam = c.req.query('since');
    const since = sinceParam ? new Date(sinceParam) : new Date(0);
    if (Number.isNaN(since.getTime())) throw badRequest('since must be an ISO timestamp');

    const db = createDb(c.env.DATABASE_URL);
    const userId = c.get('user').id;
    const now = new Date();
    const membership = await loadMembership(db, userId);
    await markSeen(db, userId);

    const pages = await Promise.all(
      TABLE_NAMES.map((name) => pullTable(db, name, userId, membership.groupIds, since)),
    );
    const entries = TABLE_NAMES.map((name, i) => [name, pages[i]!.rows] as const);
    const resume = resumePoint(pages);

    const context = await pullGroupContext(db, userId, membership.groupIds, since);

    return c.json({
      // A truncated table holds the cursor back so the next page picks up where
      // this one stopped; rows from the other tables may repeat, which is harmless.
      cursor: (resume ?? now).toISOString(),
      hasMore: resume !== null,
      // The full list, not a delta: the app drops anything belonging to a group
      // that is missing from it, which is how leaving a group clears its events.
      groupIds: membership.groupIds,
      changes: { ...Object.fromEntries(entries), ...context },
    });
  })

  .post('/push', async (c) => {
    const body = pushBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('changes payload is malformed');

    const db = createDb(c.env.DATABASE_URL);
    const userId = c.get('user').id;
    const membership = await loadMembership(db, userId);

    const applied: Record<string, number> = {};
    const rejected: Record<string, string[]> = {};
    const created: NewSharedRows = { scheduleRules: [], groupNotes: [] };

    for (const name of TABLE_NAMES) {
      const rows = body.data.changes[name];
      if (!rows?.length) continue;

      const outcome = await pushTable(db, name, userId, membership, rows);
      applied[name] = outcome.applied;
      if (outcome.rejected.length > 0) rejected[name] = outcome.rejected;
      if (name === 'scheduleRules' || name === 'groupNotes') created[name] = outcome.created;
    }

    inBackground(c, notifyNewShared(db, c.env, userId, created));
    return c.json({ cursor: new Date().toISOString(), applied, rejected });
  });
