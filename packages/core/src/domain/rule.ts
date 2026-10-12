import type { Id, Priority, SyncMeta } from './common';
import type { DurationMinutes, LocalDate, Minutes } from '../time';

export const FREQUENCIES = ['none', 'daily', 'weekly', 'monthly'] as const;

export type Frequency = (typeof FREQUENCIES)[number];

/**
 * Where an event's note and checklist live. `series` keeps one copy on the event
 * so every repeat shows it; `day` gives each occurrence its own. Meaningless for
 * a one-off, which has a single day either way.
 */
export const DETAIL_SCOPES = ['series', 'day'] as const;

export type DetailScope = (typeof DETAIL_SCOPES)[number];

/**
 * A one-off event is a rule with `freq: 'none'` — one model, one code path,
 * no `isRecurring` branching anywhere downstream.
 */
export interface ScheduleRule extends SyncMeta {
  id: Id;
  activityId: Id;
  title: string | null;
  notes: string | null;
  startMinute: Minutes;
  durationMin: DurationMinutes;
  freq: Frequency;
  detailScope: DetailScope;
  interval: number;
  byWeekday: number | null;
  byMonthDay: number | null;
  startDate: LocalDate;
  untilDate: LocalDate | null;
  priority: Priority;
  /** Null for a personal event; set when the event belongs to a group. */
  groupId: Id | null;
  /** Who created it. Survives edits by other members, so a card can say whose it is. */
  authorId: Id | null;
  /** The one member a group event is for, e.g. a shift; null means everyone. */
  assigneeId: Id | null;
}

export type ScheduleRuleDraft = Omit<ScheduleRule, keyof SyncMeta | 'id'>;

/**
 * The day a rule's details are scoped to, or null when they belong to the event
 * itself. Both the note and the checklist key off this, so the two can never
 * drift apart into different scopes.
 */
export function detailsScopeOf(
  rule: Pick<ScheduleRule, 'freq' | 'detailScope'>,
  date: LocalDate,
): LocalDate | null {
  return rule.freq !== 'none' && rule.detailScope === 'day' ? date : null;
}
