import { reviewPeriod, segmentsForDay, eachDate, type LocalDate } from '@scheduler/core';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { focusSessionsSinceQuery } from '@/db';
import { useMarks, useOccurrences } from '@/hooks';
import type { PeriodRange } from './period';

export function usePeriodReview(range: PeriodRange, today: LocalDate) {
  const occurrences = useOccurrences(range.from, range.to);
  const marks = useMarks();
  const { data: focus } = useLiveQuery(focusSessionsSinceQuery(range.from), [range.from]);

  return useMemo(() => {
    const days = new Map(eachDate(range.from, range.to).map((date) => [date, segmentsForDay(occurrences, date)]));
    return reviewPeriod({ days, marks, focus: focus ?? [], today });
  }, [occurrences, marks, focus, range.from, range.to, today]);
}
