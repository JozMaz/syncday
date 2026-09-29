import { addDays, segmentsForDay, unfinishedOn, type LocalDate } from '@scheduler/core';
import { useMemo } from 'react';
import { useMarks, useOccurrences } from '@/hooks';

export function useUnfinishedYesterday(today: LocalDate) {
  const yesterday = addDays(today, -1);
  const occurrences = useOccurrences(yesterday, yesterday);
  const marks = useMarks();

  return useMemo(
    () => ({ yesterday, items: unfinishedOn(segmentsForDay(occurrences, yesterday), marks) }),
    [occurrences, marks, yesterday],
  );
}
