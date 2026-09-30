import type { Occurrence } from '../domain';
import { MINUTES_PER_DAY, diffDays } from '../time';
import type { Moment } from './current';

export type OccurrencePhase =
  | { phase: 'upcoming'; minutesUntil: number }
  | { phase: 'running'; minutesLeft: number; progress: number }
  | { phase: 'ended'; minutesAgo: number };

/** Minutes from `now` to the occurrence's start; negative once it has begun. */
function startsIn(occurrence: Occurrence, now: Moment): number {
  return diffDays(now.date, occurrence.date) * MINUTES_PER_DAY + occurrence.startMinute - now.minute;
}

export function phaseOf(occurrence: Occurrence, now: Moment): OccurrencePhase {
  const untilStart = startsIn(occurrence, now);
  if (untilStart > 0) return { phase: 'upcoming', minutesUntil: untilStart };

  const elapsed = -untilStart;
  if (elapsed < occurrence.durationMin) {
    return {
      phase: 'running',
      minutesLeft: occurrence.durationMin - elapsed,
      progress: elapsed / occurrence.durationMin,
    };
  }
  return { phase: 'ended', minutesAgo: elapsed - occurrence.durationMin };
}
