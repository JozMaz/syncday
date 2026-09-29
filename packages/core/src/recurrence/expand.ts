import {
  occurrenceKey,
  overrideKey,
  type Occurrence,
  type OccurrenceOverride,
  type ScheduleRule,
} from '../domain';
import { MINUTES_PER_DAY, addDays, compareLocalDate, diffDays, type LocalDate } from '../time';
import { ruleOccursOn } from './matches';

export interface DateRange {
  from: LocalDate;
  to: LocalDate;
}

function indexOverrides(overrides: OccurrenceOverride[]): Map<string, OccurrenceOverride> {
  const index = new Map<string, OccurrenceOverride>();
  for (const override of overrides) {
    if (override.deletedAt) continue;
    index.set(overrideKey(override.ruleId, override.occurrenceDate), override);
  }
  return index;
}

/**
 * A block starting on the day before the window can still overlap it (Sleep at
 * 22:00 reaching into the next morning), so scanning must begin early enough to
 * catch the longest possible spill.
 */
function spillDays(rules: ScheduleRule[], overrides: OccurrenceOverride[]): number {
  let longest = 0;
  for (const rule of rules) longest = Math.max(longest, rule.durationMin);
  for (const override of overrides) longest = Math.max(longest, override.durationMin ?? 0);
  return Math.ceil(longest / MINUTES_PER_DAY);
}

function buildOccurrence(
  rule: ScheduleRule,
  date: LocalDate,
  override: OccurrenceOverride | undefined,
): Occurrence | null {
  if (override?.status === 'cancelled') return null;
  return {
    key: occurrenceKey(rule.id, date),
    ruleId: rule.id,
    activityId: override?.activityId ?? rule.activityId,
    date,
    startMinute: override?.startMinute ?? rule.startMinute,
    durationMin: override?.durationMin ?? rule.durationMin,
    title: override?.title ?? rule.title,
    notes: override?.notes ?? rule.notes,
    priority: override?.priority ?? rule.priority,
    isOverridden: override != null,
    groupId: rule.groupId,
    authorId: rule.authorId,
    assigneeId: rule.assigneeId,
  };
}

function overlapsRange(occurrence: Occurrence, range: DateRange): boolean {
  const start = diffDays(range.from, occurrence.date) * MINUTES_PER_DAY + occurrence.startMinute;
  const end = start + occurrence.durationMin;
  const rangeEnd = (diffDays(range.from, range.to) + 1) * MINUTES_PER_DAY;
  return end > 0 && start < rangeEnd;
}

export function expandRules(
  rules: ScheduleRule[],
  overrides: OccurrenceOverride[],
  range: DateRange,
): Occurrence[] {
  if (compareLocalDate(range.from, range.to) > 0) return [];

  const active = rules.filter((rule) => !rule.deletedAt);
  const overrideIndex = indexOverrides(overrides);
  const scanFrom = addDays(range.from, -spillDays(active, overrides));
  const out: Occurrence[] = [];

  for (let date = scanFrom; compareLocalDate(date, range.to) <= 0; date = addDays(date, 1)) {
    for (const rule of active) {
      if (!ruleOccursOn(rule, date)) continue;
      const occurrence = buildOccurrence(rule, date, overrideIndex.get(overrideKey(rule.id, date)));
      if (occurrence && overlapsRange(occurrence, range)) out.push(occurrence);
    }
  }

  return out.sort(
    (a, b) => compareLocalDate(a.date, b.date) || a.startMinute - b.startMinute,
  );
}

export function expandDay(
  rules: ScheduleRule[],
  overrides: OccurrenceOverride[],
  date: LocalDate,
): Occurrence[] {
  return expandRules(rules, overrides, { from: date, to: date });
}
