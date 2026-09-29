import type { DaySegment, Occurrence } from '../domain';
import { MINUTES_PER_DAY, diffDays, eachDate, type LocalDate } from '../time';

function clipToDay(occurrence: Occurrence, date: LocalDate): DaySegment | null {
  if (occurrence.durationMin <= 0) return null;

  const offsetDays = diffDays(occurrence.date, date);
  const start = occurrence.startMinute - offsetDays * MINUTES_PER_DAY;
  const end = start + occurrence.durationMin;
  if (end <= 0 || start >= MINUTES_PER_DAY) return null;

  return {
    key: `${occurrence.key}#${date}`,
    occurrenceKey: occurrence.key,
    ruleId: occurrence.ruleId,
    activityId: occurrence.activityId,
    date,
    occurrenceDate: occurrence.date,
    startMinute: Math.max(0, start),
    endMinute: Math.min(MINUTES_PER_DAY, end),
    title: occurrence.title,
    notes: occurrence.notes,
    priority: occurrence.priority,
    isOverridden: occurrence.isOverridden,
    groupId: occurrence.groupId,
    authorId: occurrence.authorId,
    assigneeId: occurrence.assigneeId,
    continuesFromPrevDay: start < 0,
    continuesToNextDay: end > MINUTES_PER_DAY,
  };
}

export function segmentsForDay(occurrences: Occurrence[], date: LocalDate): DaySegment[] {
  const out: DaySegment[] = [];
  for (const occurrence of occurrences) {
    const segment = clipToDay(occurrence, date);
    if (segment) out.push(segment);
  }
  return out.sort((a, b) => a.startMinute - b.startMinute || a.endMinute - b.endMinute);
}

export function segmentsByDay(
  occurrences: Occurrence[],
  from: LocalDate,
  to: LocalDate,
): Map<LocalDate, DaySegment[]> {
  return new Map(eachDate(from, to).map((date) => [date, segmentsForDay(occurrences, date)]));
}
