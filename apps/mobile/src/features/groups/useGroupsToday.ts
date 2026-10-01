import { expandDay, todayIn } from '@scheduler/core';
import { useMemo } from 'react';
import { useScheduleSource, useSettings } from '@/hooks';

/** How many plans each group has today, so a group reads as alive rather than as a name. */
export function useGroupsToday(): ReadonlyMap<string, number> {
  const { rules, overrides } = useScheduleSource();
  const { timeZone } = useSettings();
  const today = todayIn(timeZone);

  return useMemo(() => {
    const counts = new Map<string, number>();
    const shared = rules.filter((rule) => rule.groupId);
    for (const occurrence of expandDay(shared, overrides, today)) {
      if (occurrence.date !== today || !occurrence.groupId) continue;
      counts.set(occurrence.groupId, (counts.get(occurrence.groupId) ?? 0) + 1);
    }
    return counts;
  }, [rules, overrides, today]);
}
