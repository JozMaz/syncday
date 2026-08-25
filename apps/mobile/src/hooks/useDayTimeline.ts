import {
  addDays,
  buildDayTimeline,
  buildNowSnapshot,
  segmentsForDay,
  type LocalDate,
  type Moment,
} from '@scheduler/core';
import { useMemo } from 'react';
import { useOccurrences } from './useSchedule';

export function useDayTimeline(date: LocalDate) {
  const occurrences = useOccurrences(date, date);

  return useMemo(() => {
    const segments = segmentsForDay(occurrences, date);
    return { segments, items: buildDayTimeline(segments) };
  }, [occurrences, date]);
}

/** Looks a day ahead so the "next" block survives the end of the evening. */
export function useNowSnapshot(moment: Moment) {
  const occurrences = useOccurrences(moment.date, addDays(moment.date, 1));

  return useMemo(() => {
    const segments = [
      ...segmentsForDay(occurrences, moment.date),
      ...segmentsForDay(occurrences, addDays(moment.date, 1)),
    ];
    return buildNowSnapshot(segments, moment);
  }, [occurrences, moment]);
}
