import { canEditShared, type SharedRow } from '@scheduler/core';
import { useCallback } from 'react';
import { useViewerId } from '@/sync';
import { useGroups } from './useGroups';

export type EditCheck = (row: SharedRow) => boolean;

/**
 * The app's half of the permission check. The server runs the same function on
 * every push, so the controls the interface hides are exactly the writes the
 * server would refuse.
 */
export function useCanEdit(): EditCheck {
  const viewerId = useViewerId();
  const { access } = useGroups();

  return useCallback(
    (row: SharedRow) => (viewerId ? canEditShared(row, viewerId, access) : true),
    [viewerId, access],
  );
}
