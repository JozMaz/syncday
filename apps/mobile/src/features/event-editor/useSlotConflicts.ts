import { conflictsWithSlot, segmentsForDay, MINUTES_PER_DAY, type LocalDate } from '@scheduler/core';
import { useMemo } from 'react';
import { useOccurrences } from '@/hooks';

/** What the time being picked would clash with; past midnight is not checked. */
export function useSlotConflicts(date: LocalDate, startMinute: number, durationMin: number, ruleId?: string) {
  const occurrences = useOccurrences(date, date);
  return useMemo(
    () =>
      conflictsWithSlot(
        {
          startMinute,
          endMinute: Math.min(MINUTES_PER_DAY, startMinute + durationMin),
          ruleId,
        },
        segmentsForDay(occurrences, date),
      ),
    [occurrences, date, startMinute, durationMin, ruleId],
  );
}
