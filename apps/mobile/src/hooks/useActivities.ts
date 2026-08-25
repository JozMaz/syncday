import { mergeActivityChoices, type Activity, type Id } from '@scheduler/core';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { activeActivitiesQuery, toActivity } from '@/db';

export interface ActivityIndex {
  /** Everything the user owns, including entries hidden from pickers. */
  list: Activity[];
  /** What pickers offer: personal, not archived, in the user's own order. */
  visible: Activity[];
  byId: Map<Id, Activity>;
}

export function useActivities(): ActivityIndex {
  const { data } = useLiveQuery(activeActivitiesQuery);

  return useMemo(() => {
    const list = (data ?? []).map(toActivity);
    return {
      list,
      visible: list.filter((activity) => !activity.isArchived && !activity.groupId),
      byId: new Map(list.map((activity) => [activity.id, activity])),
    };
  }, [data]);
}

export function useActivity(id: Id | undefined): Activity | undefined {
  const { byId } = useActivities();
  return id ? byId.get(id) : undefined;
}

/**
 * What the picker offers for a given target. A personal event sees the personal
 * library; a group event sees the group's own activities with the personal ones
 * that have no counterpart there yet.
 */
export function useActivityChoices(groupId: string | null): Activity[] {
  const { list, visible } = useActivities();

  return useMemo(() => {
    if (!groupId) return visible;

    const inGroup = list.filter(
      (activity) => activity.groupId === groupId && !activity.isArchived,
    );
    return mergeActivityChoices(inGroup, visible);
  }, [list, visible, groupId]);
}
