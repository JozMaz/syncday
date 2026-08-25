import type { DaySegment } from '../domain';
import { MINUTES_PER_DAY, diffDays, type LocalDate, type Minutes } from '../time';

export interface Moment {
  date: LocalDate;
  minute: Minutes;
}

function startAbs(segment: DaySegment, reference: LocalDate): number {
  return diffDays(reference, segment.date) * MINUTES_PER_DAY + segment.startMinute;
}

function endAbs(segment: DaySegment, reference: LocalDate): number {
  return diffDays(reference, segment.date) * MINUTES_PER_DAY + segment.endMinute;
}

/**
 * With nested blocks (a Meeting inside Work) the innermost one is what the user
 * is actually doing, so the latest-started candidate wins.
 */
export function findCurrentSegment(segments: DaySegment[], moment: Moment): DaySegment | null {
  let best: DaySegment | null = null;
  let bestStart = -Infinity;

  for (const segment of segments) {
    const start = startAbs(segment, moment.date);
    const end = endAbs(segment, moment.date);
    if (start > moment.minute || end <= moment.minute) continue;
    if (start > bestStart) {
      best = segment;
      bestStart = start;
    }
  }
  return best;
}

export function findNextSegment(segments: DaySegment[], moment: Moment): DaySegment | null {
  let best: DaySegment | null = null;
  let bestStart = Infinity;

  for (const segment of segments) {
    const start = startAbs(segment, moment.date);
    if (start <= moment.minute || start >= bestStart) continue;
    best = segment;
    bestStart = start;
  }
  return best;
}

export function segmentProgress(segment: DaySegment, moment: Moment): number {
  const start = startAbs(segment, moment.date);
  const end = endAbs(segment, moment.date);
  if (end <= start) return 0;
  return Math.min(1, Math.max(0, (moment.minute - start) / (end - start)));
}

export function minutesRemaining(segment: DaySegment, moment: Moment): number {
  return Math.max(0, endAbs(segment, moment.date) - moment.minute);
}

export function minutesUntil(segment: DaySegment, moment: Moment): number {
  return Math.max(0, startAbs(segment, moment.date) - moment.minute);
}

export interface NowSnapshot {
  current: DaySegment | null;
  next: DaySegment | null;
  progress: number;
  remainingMin: number;
  untilNextMin: number | null;
}

/** Shared by the Today header card and every widget family. */
export function buildNowSnapshot(segments: DaySegment[], moment: Moment): NowSnapshot {
  const current = findCurrentSegment(segments, moment);
  const next = findNextSegment(segments, moment);
  return {
    current,
    next,
    progress: current ? segmentProgress(current, moment) : 0,
    remainingMin: current ? minutesRemaining(current, moment) : 0,
    untilNextMin: next ? minutesUntil(next, moment) : null,
  };
}
