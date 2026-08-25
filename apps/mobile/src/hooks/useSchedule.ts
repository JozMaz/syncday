import {
  expandRules,
  type LocalDate,
  type OccurrenceOverride,
  type ScheduleRule,
} from '@scheduler/core';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { activeOverridesQuery, activeRulesQuery, toOverride, toRule } from '@/db';

export interface ScheduleSource {
  rules: ScheduleRule[];
  overrides: OccurrenceOverride[];
}

export function useScheduleSource(): ScheduleSource {
  const rules = useLiveQuery(activeRulesQuery);
  const overrides = useLiveQuery(activeOverridesQuery);

  return useMemo(
    () => ({
      rules: (rules.data ?? []).map(toRule),
      overrides: (overrides.data ?? []).map(toOverride),
    }),
    [rules.data, overrides.data],
  );
}

export function useOccurrences(from: LocalDate, to: LocalDate) {
  const { rules, overrides } = useScheduleSource();
  return useMemo(
    () => expandRules(rules, overrides, { from, to }),
    [rules, overrides, from, to],
  );
}
