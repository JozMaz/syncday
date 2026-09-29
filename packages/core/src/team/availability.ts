import type { DaySegment, Id } from '../domain';
import { findGaps, type Gap, type Span } from '../timeline';

export interface BusyBlock extends Span {
  /** Shown for group events; null for someone's private time, which only reads as busy. */
  title: string | null;
  ruleId: Id | null;
}

/**
 * What keeps one member busy on a day: group events meant for them (or for
 * everyone), plus their own events when they chose to share being busy.
 */
export function busyFor(
  userId: Id,
  groupSegments: readonly DaySegment[],
  personalSegments: readonly DaySegment[],
): BusyBlock[] {
  const group = groupSegments
    .filter((segment) => !segment.assigneeId || segment.assigneeId === userId)
    .map((segment) => ({
      startMinute: segment.startMinute,
      endMinute: segment.endMinute,
      title: segment.title,
      ruleId: segment.ruleId,
    }));
  const own = personalSegments.map((segment) => ({
    startMinute: segment.startMinute,
    endMinute: segment.endMinute,
    title: null,
    ruleId: null,
  }));
  return [...group, ...own].sort((a, b) => a.startMinute - b.startMinute);
}

export interface SlotOptions {
  minMinutes: number;
  dayStart?: number;
  dayEnd?: number;
  /** Nothing earlier than this, e.g. now when looking at today. */
  notBefore?: number;
}

/** Stretches where every chosen person is free, long enough for the meeting. */
export function commonFreeSlots(busy: readonly Span[][], options: SlotOptions): Gap[] {
  const { minMinutes, dayStart = 480, dayEnd = 1080, notBefore = 0 } = options;
  const from = Math.max(dayStart, notBefore);
  const blocks: Span[] = [
    { startMinute: 0, endMinute: from },
    ...busy.flat(),
    { startMinute: dayEnd, endMinute: 1440 },
  ].sort((a, b) => a.startMinute - b.startMinute || a.endMinute - b.endMinute);

  return findGaps(blocks, { minMinutes }).filter(
    (gap) => gap.startMinute >= from && gap.endMinute <= dayEnd,
  );
}
