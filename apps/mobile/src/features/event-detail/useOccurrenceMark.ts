import { markOf, type Occurrence } from '@scheduler/core';
import { useMemo } from 'react';
import { clearMark, markOccurrence } from '@/db';
import { useDoneToggle } from '@/features/today';
import { useMarks } from '@/hooks';

export function useOccurrenceMark(occurrence: Occurrence | null) {
  const marks = useMarks();
  const target = useMemo(
    () => (occurrence ? { ruleId: occurrence.ruleId, occurrenceDate: occurrence.date } : null),
    [occurrence],
  );
  const stored = target ? markOf(marks, target.ruleId, target.occurrenceDate) : null;
  const { mark, toggle } = useDoneToggle(target, stored);

  return {
    mark,
    complete: toggle,
    skip: () => {
      if (target) void markOccurrence(target.ruleId, target.occurrenceDate, 'skipped');
    },
    undo: () => {
      if (mark === 'done') toggle();
      else if (target) void clearMark(target.ruleId, target.occurrenceDate);
    },
  };
}
