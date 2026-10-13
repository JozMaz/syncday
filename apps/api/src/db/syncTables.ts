import {
  activities,
  checklistItems,
  dayTemplates,
  eventResponses,
  focusSessions,
  groupNotes,
  habitLogs,
  habits,
  occurrenceMarks,
  occurrenceOverrides,
  reminders,
  scheduleRules,
  userSettings,
} from './schema';

/** Tables whose rows can belong to a group and are therefore shared. */
export const SHARED_TABLES = {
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
export const PRIVATE_TABLES = {
  reminders,
  userSettings,
  occurrenceMarks,
  focusSessions,
  dayTemplates,
} as const;
