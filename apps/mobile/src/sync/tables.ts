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
  profiles,
  reminders,
  scheduleRules,
  userSettings,
} from '@/db';

/**
 * One registry drives both push and pull, so a new table cannot be added to one
 * direction and forgotten in the other.
 */
export const SYNC_TABLES = {
  activities,
  scheduleRules,
  occurrenceOverrides,
  reminders,
  checklistItems,
  userSettings,
  occurrenceMarks,
  habits,
  habitLogs,
  focusSessions,
  eventResponses,
  groupNotes,
} as const;

export type SyncTableName = keyof typeof SYNC_TABLES;

export const SYNC_TABLE_NAMES = Object.keys(SYNC_TABLES) as SyncTableName[];

/**
 * Server-owned tables. They arrive through pull and are never pushed, which is
 * what stops a device writing itself into a group or handing itself a role.
 */
export const MIRROR_TABLES = { groups, groupMembers, profiles } as const;

export type MirrorTableName = keyof typeof MIRROR_TABLES;

export const MIRROR_TABLE_NAMES = Object.keys(MIRROR_TABLES) as MirrorTableName[];

/** Columns the server owns or that are local bookkeeping; never sent or stored. */
export const STRIPPED_COLUMNS = ['userId', 'syncStatus'] as const;

export function stripServerColumns<T extends Record<string, unknown>>(row: T) {
  const copy = { ...row };
  for (const column of STRIPPED_COLUMNS) delete copy[column];
  return copy;
}
