import { addDays, suggestForGap, type Gap, type LocalDate } from '@scheduler/core';
import { useMemo } from 'react';
import { useActivities, useOccurrences } from '@/hooks';

const HISTORY_DAYS = 28;

export function useGapSuggestions(date: LocalDate, gap: Gap) {
  const { visible, byId } = useActivities();
  const history = useOccurrences(addDays(date, -HISTORY_DAYS), addDays(date, -1));

  const suggestions = useMemo(
    () => suggestForGap(gap, visible, history, 4),
    [gap.startMinute, gap.endMinute, visible, history],
  );
  return { suggestions, byId };
}
