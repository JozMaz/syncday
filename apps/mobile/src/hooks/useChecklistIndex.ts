import { itemsForScope, type ChecklistItem, type Id, type LocalDate } from '@scheduler/core';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useCallback, useMemo } from 'react';
import { activeChecklistQuery, toChecklistItem } from '@/db';

export type ChecklistLookup = (ruleId: Id, scope: LocalDate | null) => ChecklistItem[];

/**
 * One query for the whole day rather than one per card; the day view renders
 * many cards and each would otherwise open its own live query.
 */
export function useChecklistIndex(): ChecklistLookup {
  const { data } = useLiveQuery(activeChecklistQuery);
  const items = useMemo(() => (data ?? []).map(toChecklistItem), [data]);

  return useCallback(
    (ruleId, scope) => itemsForScope(items, ruleId, scope),
    [items],
  );
}
