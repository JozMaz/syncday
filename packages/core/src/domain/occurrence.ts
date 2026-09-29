import type { Id, Priority } from './common';
import type { DurationMinutes, LocalDate, Minutes } from '../time';

/** A single materialised instance of a rule, before being clipped to a day. */
export interface Occurrence {
  key: string;
  ruleId: Id;
  activityId: Id;
  date: LocalDate;
  startMinute: Minutes;
  durationMin: DurationMinutes;
  title: string | null;
  notes: string | null;
  priority: Priority;
  isOverridden: boolean;
  groupId: Id | null;
  authorId: Id | null;
  assigneeId: Id | null;
}

/** An occurrence clipped to one calendar day, ready to render. */
export interface DaySegment {
  key: string;
  occurrenceKey: string;
  ruleId: Id;
  activityId: Id;
  /** The day this segment is drawn on. */
  date: LocalDate;
  /**
   * The day the underlying occurrence started, which differs from `date` for
   * the tail of a block that ran past midnight. Anything scoped to the
   * occurrence — notes, checklists — must key off this, not `date`.
   */
  occurrenceDate: LocalDate;
  startMinute: Minutes;
  endMinute: Minutes;
  title: string | null;
  notes: string | null;
  priority: Priority;
  isOverridden: boolean;
  groupId: Id | null;
  authorId: Id | null;
  assigneeId: Id | null;
  continuesFromPrevDay: boolean;
  continuesToNextDay: boolean;
}

export function occurrenceKey(ruleId: Id, date: LocalDate): string {
  return `${ruleId}:${date}`;
}
