import { useEffect, useRef } from 'react';
import { useActivities } from '@/hooks';
import { pickCreatedActivity } from './pickCreatedActivity';

/** Selects an activity created while the editor was open. */
export function useSelectCreatedActivity(onSelect: (activityId: string) => void) {
  const { list } = useActivities();
  const handledAfter = useRef(new Date().toISOString());

  useEffect(() => {
    const created = pickCreatedActivity(list, handledAfter.current);
    if (!created) return;

    handledAfter.current = created.createdAt;
    onSelect(created.id);
  }, [list, onSelect]);
}
