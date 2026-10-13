import {
  COLOR_KEYS,
  DETAIL_SCOPES,
  FREQUENCIES,
  HABIT_KINDS,
  HABIT_UNITS,
  MARK_OUTCOMES,
  OVERRIDE_STATUSES,
  PRIORITIES,
  REMINDER_ANCHORS,
  RSVP_ANSWERS,
  THEME_IDS,
  THEME_MODES,
  isLocalDate,
} from '@syncday/core';
import { z } from 'zod';
import type { IncomingRow, TableName } from './tables';

export const TEXT_LIMITS = {
  name: 80,
  symbol: 64,
  title: 200,
  notes: 20000,
  noteText: 2000,
  checklistText: 500,
} as const;

/** The most plans one day template holds, as the app caps it. */
export const DAY_TEMPLATE_ITEMS = 60;

/** Any UUID: the apps mint v7, and nothing gains from refusing an older version. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const nullable = <T extends z.ZodType>(schema: T) =>
  schema.nullish().transform((value) => value ?? null);

const int = (min: number, max: number) => z.number().int().min(min).max(max);
const text = (max: number) => z.string().max(max);

const id = z.string().regex(UUID);
const instant = z.iso.datetime({ offset: true });
const date = instant.transform((value) => new Date(value));
const localDate = z.string().refine(isLocalDate);
const minute = int(0, 1440);
const sortOrder = int(-1_000_000, 1_000_000);
const weekdayMask = int(0, 127);
const amount = int(-1_000_000_000, 1_000_000_000);
const offset = int(-527_040, 527_040);

const meta = {
  id,
  createdAt: date,
  updatedAt: date,
  deletedAt: nullable(date),
};

const shared = { groupId: nullable(id) };

const SCHEMAS = {
  activities: z.object({
    ...meta,
    ...shared,
    name: text(TEXT_LIMITS.name),
    symbol: text(TEXT_LIMITS.symbol),
    color: z.enum(COLOR_KEYS),
    defaultDurationMin: minute,
    sortOrder: sortOrder.default(0),
    isArchived: z.boolean().default(false),
  }),
  scheduleRules: z.object({
    ...meta,
    ...shared,
    activityId: id,
    title: nullable(text(TEXT_LIMITS.title)),
    notes: nullable(text(TEXT_LIMITS.notes)),
    startMinute: minute,
    durationMin: minute,
    freq: z.enum(FREQUENCIES).default('none'),
    detailScope: z.enum(DETAIL_SCOPES).default('series'),
    interval: int(1, 1000).default(1),
    byWeekday: nullable(weekdayMask),
    byMonthDay: nullable(int(1, 31)),
    startDate: localDate,
    untilDate: nullable(localDate),
    priority: z.enum(PRIORITIES).default('none'),
    assigneeId: nullable(id),
  }),
  occurrenceOverrides: z.object({
    ...meta,
    ...shared,
    ruleId: id,
    occurrenceDate: localDate,
    status: z.enum(OVERRIDE_STATUSES),
    startMinute: nullable(minute),
    durationMin: nullable(minute),
    activityId: nullable(id),
    title: nullable(text(TEXT_LIMITS.title)),
    notes: nullable(text(TEXT_LIMITS.notes)),
    priority: nullable(z.enum(PRIORITIES)),
  }),
  checklistItems: z.object({
    ...meta,
    ...shared,
    ruleId: id,
    occurrenceDate: nullable(localDate),
    text: text(TEXT_LIMITS.checklistText),
    doneOn: nullable(localDate),
    sortOrder: sortOrder.default(0),
    indent: nullable(z.number().int().min(0).max(3)),
  }),
  habits: z.object({
    ...meta,
    ...shared,
    name: text(TEXT_LIMITS.name),
    symbol: text(TEXT_LIMITS.symbol),
    color: z.enum(COLOR_KEYS),
    kind: z.enum(HABIT_KINDS),
    unit: z.enum(HABIT_UNITS),
    target: int(0, 1_000_000_000),
    step: int(0, 1_000_000_000),
    byWeekday: nullable(weekdayMask),
    remindEveryMin: nullable(int(1, 1440)),
    windowFrom: minute,
    windowTo: minute,
    sortOrder: sortOrder.default(0),
    isArchived: z.boolean().default(false),
    assigneeId: nullable(id),
  }),
  habitLogs: z.object({
    ...meta,
    ...shared,
    habitId: id,
    date: localDate,
    amount,
    minute,
  }),
  eventResponses: z.object({
    ...meta,
    ...shared,
    ruleId: id,
    occurrenceDate: localDate,
    answer: z.enum(RSVP_ANSWERS),
  }),
  groupNotes: z.object({
    ...meta,
    ...shared,
    text: text(TEXT_LIMITS.noteText),
  }),
  reminders: z.object({
    ...meta,
    ruleId: id,
    anchor: z.enum(REMINDER_ANCHORS).default('start'),
    offsetMin: offset,
    enabled: z.boolean().default(true),
  }),
  userSettings: z.object({
    ...meta,
    // Replaced with the caller's own id before anything is written.
    id: z.string().max(64),
    themeMode: z.enum(THEME_MODES).default('system'),
    accentLight: z.enum(COLOR_KEYS).default('blue'),
    accentDark: z.enum(COLOR_KEYS).default('indigo'),
    weekStart: int(0, 6).default(1),
    defaultReminders: z
      .array(z.object({ anchor: z.enum(REMINDER_ANCHORS), offsetMin: offset }))
      .max(20),
    quietHoursEnabled: z.boolean().default(false),
    quietHoursFrom: minute.default(1320),
    quietHoursTo: minute.default(480),
    briefingMinute: nullable(minute),
    reviewMinute: nullable(minute),
    themeId: z.enum(THEME_IDS).default('default'),
  }),
  occurrenceMarks: z.object({
    ...meta,
    ruleId: id,
    occurrenceDate: localDate,
    outcome: z.enum(MARK_OUTCOMES),
  }),
  focusSessions: z.object({
    ...meta,
    activityId: nullable(id),
    ruleId: nullable(id),
    date: localDate,
    startedAt: instant,
    minutes: minute,
  }),
  dayTemplates: z.object({
    ...meta,
    name: text(TEXT_LIMITS.name),
    items: z
      .array(
        z.object({
          activityId: id,
          title: nullable(text(TEXT_LIMITS.title)),
          startMinute: int(0, 1439),
          durationMin: int(1, 1440),
          priority: z.enum(PRIORITIES).default('none'),
          groupId: nullable(id),
        }),
      )
      .max(DAY_TEMPLATE_ITEMS),
  }),
} satisfies Record<TableName, z.ZodType>;

/**
 * The row as the server will store it, or null when any field is off. Unknown
 * keys are dropped, which is also how ownership fields a device sends get
 * ignored: the server sets those itself.
 */
export function parseRow(name: TableName, raw: unknown): IncomingRow | null {
  const result = SCHEMAS[name].safeParse(raw);
  return result.success ? (result.data as IncomingRow) : null;
}

/** The id to name in `rejected` for a row that did not even parse. */
export function rawId(raw: unknown): string | null {
  const value = typeof raw === 'object' && raw !== null ? (raw as { id?: unknown }).id : null;
  return typeof value === 'string' && value.length <= 128 ? value : null;
}
