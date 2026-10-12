import { and, eq, inArray, isNull, or, type SQL } from 'drizzle-orm';
import { SHARED_TABLES } from '../db/syncTables';
import { TABLES, isShared, type SharedTableName, type TableName } from './tables';

/**
 * What the caller may see: their own personal rows, plus everything belonging
 * to a group they are in. A row they authored inside a group they have since
 * left is deliberately excluded — it belongs to the group, not to them.
 */
export function visibilityFilter(name: TableName, userId: string, groupIds: string[]): SQL | undefined {
  if (!isShared(name)) return eq(TABLES[name].userId, userId);

  const shared = SHARED_TABLES[name];
  const own = and(isNull(shared.groupId), eq(shared.userId, userId));
  return groupIds.length > 0 ? or(own, inArray(shared.groupId, groupIds)) : own;
}

/** Rows the caller created, minus those left behind in groups they are no longer in. */
export function ownedFilter(name: SharedTableName, userId: string, groupIds: string[]): SQL | undefined {
  const shared = SHARED_TABLES[name];
  const reachable =
    groupIds.length > 0 ? or(isNull(shared.groupId), inArray(shared.groupId, groupIds)) : isNull(shared.groupId);
  return and(eq(shared.userId, userId), reachable);
}
