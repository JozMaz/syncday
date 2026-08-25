import { itemsForScope, type ChecklistItem, type LocalDate } from '@scheduler/core';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { activeChecklistQuery, toChecklistItem } from '@/db';

export function useChecklist(ruleId: string, scope: LocalDate | null): ChecklistItem[] {
  const { data } = useLiveQuery(activeChecklistQuery);

  return useMemo(
    () => itemsForScope((data ?? []).map(toChecklistItem), ruleId, scope),
    [data, ruleId, scope],
  );
}
