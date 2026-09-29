import type { DaySegment } from '@scheduler/core';
import { useActivities, useGroups } from '@/hooks';
import { t } from '@/i18n';
import { conflictLabel } from './conflictLabel';

/** The line that says what an event clashes with, or null when it clashes with nothing. */
export function useConflictText(conflicts: readonly DaySegment[] | undefined): string | null {
  const { byId: activities } = useActivities();
  const { byId: groups } = useGroups();
  const first = conflicts?.[0];
  if (!first) return null;

  const title = first.title ?? activities.get(first.activityId)?.name ?? t('today.untitled');
  const group = first.groupId ? (groups.get(first.groupId)?.group.name ?? null) : null;
  const label = conflictLabel({ title, group }, conflicts.length - 1);
  return t(label.key, label.params);
}
