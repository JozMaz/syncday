import { overlapWindow, type Activity, type DaySegment, type LocalDate, type OverlapWindow } from '@scheduler/core';
import { useMemo } from 'react';
import { useActivities, useDayTimeline } from '@/hooks';
import { t } from '@/i18n';

export interface OverlapBlock {
  segment: DaySegment;
  activity: Activity | undefined;
  title: string;
}

export interface OverlapEntry extends OverlapBlock {
  window: OverlapWindow;
}

export interface EventOverlaps {
  self: OverlapBlock;
  entries: OverlapEntry[];
}

/**
 * What this occurrence collides with on the day, and exactly when. Worked out
 * against every scope, the same way the day list warns about it.
 */
export function useEventOverlaps(ruleId: string, date: LocalDate): EventOverlaps | null {
  const { segments, conflicts } = useDayTimeline(date, 'all');
  const { byId } = useActivities();

  return useMemo(() => {
    const block = (segment: DaySegment): OverlapBlock => {
      const activity = byId.get(segment.activityId);
      return { segment, activity, title: segment.title ?? activity?.name ?? t('today.untitled') };
    };

    const self = segments.find((segment) => segment.ruleId === ruleId);
    if (!self) return null;

    const entries = (conflicts.get(self.key) ?? []).flatMap((segment) => {
      const window = overlapWindow(self, segment);
      return window ? [{ ...block(segment), window }] : [];
    });

    return { self: block(self), entries };
  }, [segments, conflicts, byId, ruleId]);
}
