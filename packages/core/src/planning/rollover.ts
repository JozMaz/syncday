import { markOf, type DaySegment, type MarkIndex } from '../domain';
import { findGaps, type Span } from '../timeline';
import type { Minutes } from '../time';

/**
 * Occurrences from a day that nobody marked done or missed. Only whole events
 * that started on that day count; the tail of last night's block does not.
 */
export function unfinishedOn(segments: readonly DaySegment[], marks: MarkIndex): DaySegment[] {
  return segments.filter(
    (segment) =>
      !segment.continuesFromPrevDay &&
      markOf(marks, segment.ruleId, segment.occurrenceDate) === null,
  );
}

export interface RolloverSlot {
  segment: DaySegment;
  startMinute: Minutes;
}

export interface RolloverOptions {
  /** Nothing is placed before this, e.g. the current minute when moving to today. */
  notBefore?: Minutes;
  dayStart?: Minutes;
  dayEnd?: Minutes;
}

/**
 * Finds each carried-over event the first free stretch that fits on the target
 * day, packing them in order. One that fits nowhere keeps its original time.
 */
export function planRollover(
  items: readonly DaySegment[],
  targetDay: readonly DaySegment[],
  { notBefore = 0, dayStart = 480, dayEnd = 1320 }: RolloverOptions = {},
): RolloverSlot[] {
  const from = Math.max(dayStart, notBefore);
  const taken: Span[] = targetDay.map((segment) => ({
    startMinute: segment.startMinute,
    endMinute: segment.endMinute,
  }));
  const out: RolloverSlot[] = [];

  for (const segment of items) {
    const duration = segment.endMinute - segment.startMinute;
    const bounds = [
      { startMinute: 0, endMinute: from },
      ...taken,
      { startMinute: dayEnd, endMinute: dayEnd },
    ].sort((a, b) => a.startMinute - b.startMinute);

    const gap = findGaps(bounds, { minMinutes: duration }).find(
      (candidate) => candidate.startMinute >= from && candidate.startMinute + duration <= dayEnd,
    );
    const startMinute = gap ? gap.startMinute : segment.startMinute;
    out.push({ segment, startMinute });
    taken.push({ startMinute, endMinute: startMinute + duration });
  }

  return out;
}
