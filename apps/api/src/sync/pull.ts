import { and, asc, eq, gt, inArray, isNull, or } from 'drizzle-orm';
import type { Database } from '../db/client';
import { groupMembers, groups, users } from '../db/schema';
import { withOwnerPlans } from '../lib/groupLimits';
import type { Membership } from '../lib/membership';
import { PULL_PAGE_SIZE, cutPage } from '../lib/pageCursor';
import { toProfile } from '../lib/profile';
import { TABLES, TABLE_NAMES, forDevice, type TableName } from './tables';
import { lagged } from './timestamps';
import { visibilityFilter } from './visibility';

async function pullTable(db: Database, name: TableName, userId: string, groupIds: string[], since: Date) {
  const table = TABLES[name];
  const rows = await db
    .select()
    .from(table)
    .where(and(visibilityFilter(name, userId, groupIds), gt(table.updatedAt, since)))
    .orderBy(asc(table.updatedAt), asc(table.id))
    .limit(PULL_PAGE_SIZE + 1);
  const page = cutPage(rows);
  return { ...page, rows: page.rows.map(forDevice) };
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

/**
 * Where the next pull starts. A truncated table holds it back so the next page
 * picks up where this one stopped; either way it trails now, so a write that
 * commits a moment after this pull is still picked up by the next one.
 */
function nextCursor(pages: { resumeAfter: Date | null }[], now: Date) {
  const points = pages.map((page) => page.resumeAfter).filter((at): at is Date => at !== null);
  const latest = lagged(now).getTime();
  return {
    cursor: new Date(Math.min(latest, ...points.map((at) => at.getTime()))),
    hasMore: points.length > 0,
  };
}

export async function pullChanges(db: Database, userId: string, membership: Membership, since: Date) {
  const now = new Date();
  const pages = await Promise.all(
    TABLE_NAMES.map((name) => pullTable(db, name, userId, membership.groupIds, since)),
  );
  const { cursor, hasMore } = nextCursor(pages, now);
  const context = await pullGroupContext(db, userId, membership.groupIds, since);

  return {
    cursor: cursor.toISOString(),
    hasMore,
    // The full list, not a delta: the app drops anything belonging to a group
    // that is missing from it, which is how leaving a group clears its events.
    groupIds: membership.groupIds,
    changes: {
      ...Object.fromEntries(TABLE_NAMES.map((name, i) => [name, pages[i]!.rows])),
      ...context,
    },
  };
}
