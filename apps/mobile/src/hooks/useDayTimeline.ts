import {
  addDays,
  buildDayTimeline,
  buildNowSnapshot,
  conflictsFor,
  inScope,
  segmentsForDay,
  type LocalDate,
  type Moment,
  type Scope,
} from '@scheduler/core';
import { useMemo } from 'react';
import { useOccurrences } from './useSchedule';

/**
 * The day as one scope sees it. Conflicts are worked out against everything,
 * so a personal block still warns about the meeting it clashes with at work.
 */
export function useDayTimeline(date: LocalDate, scope: Scope = 'all') {
  const occurrences = useOccurrences(date, date);

  return useMemo(() => {
    const segments = segmentsForDay(occurrences, date);
    const visible = segments.filter((segment) => inScope(segment, scope));
    return {
      segments,
      visible,
      items: buildDayTimeline(visible),
      conflicts: conflictsFor(segments),
    };
  }, [occurrences, date, scope]);
}

/** Looks a day ahead so the "next" block survives the end of the evening. */
export function useNowSnapshot(moment: Moment, scope: Scope = 'all') {
  const occurrences = useOccurrences(moment.date, addDays(moment.date, 1));

  return useMemo(() => {
    const segments = [
      ...segmentsForDay(occurrences, moment.date),
      ...segmentsForDay(occurrences, addDays(moment.date, 1)),
    ].filter((segment) => inScope(segment, scope));
    return buildNowSnapshot(segments, moment);
  }, [occurrences, moment, scope]);
}
