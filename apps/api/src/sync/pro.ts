import { isPro, type Plan } from '@syncday/core';
import type { Ownership } from './authorize';
import type { IncomingRow, TableName } from './tables';

/**
 * Group features paid for by the owner's Pro, as the app gates them: answers,
 * announcements and shared goals. Logging a shared goal stays open after the
 * plan lapses, as it does in the app, and anything may still be deleted.
 */
export const PRO_TABLES: ReadonlySet<TableName> = new Set(['groupNotes', 'eventResponses', 'habits']);

export function lacksGroupPro(
  name: TableName,
  row: IncomingRow,
  ownership: Ownership,
  plans: Map<string, Plan>,
): boolean {
  const groupId = ownership.groupId;
  return PRO_TABLES.has(name) && !!groupId && !row.deletedAt && !isPro(plans.get(groupId) ?? 'free');
}
