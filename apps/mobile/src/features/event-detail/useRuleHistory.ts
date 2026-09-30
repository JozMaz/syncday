import {
  addDays,
  expandRules,
  occurrenceHistory,
  type OccurrenceHistory,
  type ScheduleRule,
} from '@scheduler/core';
import { useMemo } from 'react';
import { useMarks, useNow, useScheduleSource, useSettings } from '@/hooks';

const ENTRIES = 12;

/** Far enough back to reach the last dozen occurrences at the rule's pace. */
function lookbackDays(rule: ScheduleRule): number {
  const days = { none: 0, daily: 1, weekly: 7, monthly: 31 }[rule.freq];
  return days * rule.interval * ENTRIES;
}

export function useRuleHistory(rule: ScheduleRule): OccurrenceHistory | null {
  const { overrides } = useScheduleSource();
  const marks = useMarks();
  const { timeZone } = useSettings();
  const now = useNow(timeZone);

  return useMemo(() => {
    if (rule.freq === 'none') return null;
    const occurrences = expandRules([rule], overrides, {
      from: addDays(now.date, -lookbackDays(rule)),
      to: now.date,
    }).filter((occurrence) => occurrence.ruleId === rule.id);
    return occurrenceHistory(occurrences, marks, now, ENTRIES);
  }, [rule, overrides, marks, now]);
}
