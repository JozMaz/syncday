import type { ColorKey, Id, SyncMeta } from '../domain';
import type { LocalDate, Minutes } from '../time';

/**
 * `water` and `counter` add up towards a target; `check` is a single tick a day.
 * Water is its own kind only so it can carry its own wording and glass sizes.
 */
export const HABIT_KINDS = ['water', 'counter', 'check'] as const;

export type HabitKind = (typeof HABIT_KINDS)[number];

export const HABIT_UNITS = ['ml', 'steps', 'min', 'pages', 'times'] as const;

export type HabitUnit = (typeof HABIT_UNITS)[number];

export interface Habit extends SyncMeta {
  id: Id;
  name: string;
  symbol: string;
  color: ColorKey;
  kind: HabitKind;
  unit: HabitUnit;
  target: number;
  /** What one tap adds, e.g. a 250 ml glass. */
  step: number;
  /** Days of the week it is set for, as a weekday mask; null means every day. */
  byWeekday: number | null;
  /** Null for no reminders. */
  remindEveryMin: number | null;
  windowFrom: Minutes;
  windowTo: Minutes;
  sortOrder: number;
  isArchived: boolean;
  /** Set for a goal shared with a group, e.g. water for the whole family. */
  groupId: Id | null;
  authorId: Id | null;
  /** Who it is for inside the group; null means every member, each on their own. */
  assigneeId: Id | null;
}

/**
 * One row per tap rather than a running total per day, so two devices logging
 * at once add up instead of overwriting each other. Undo tombstones a row.
 */
export interface HabitLog extends SyncMeta {
  id: Id;
  habitId: Id;
  date: LocalDate;
  amount: number;
  /** Minute of the day it was logged, which paces the next reminder. */
  minute: Minutes;
  /** Copied from the habit so the log is visible to the same group. */
  groupId: Id | null;
  /** Who logged it; null only until the server has stamped it. */
  authorId: Id | null;
}

export type HabitDraft = Omit<
  Habit,
  keyof SyncMeta | 'id' | 'sortOrder' | 'isArchived' | 'groupId' | 'authorId' | 'assigneeId'
>;

/** Who a new habit is for: just me, a whole group, or one person in it. */
export interface HabitAudience {
  groupId: Id | null;
  assigneeId: Id | null;
}
