import {
  addDays,
  detailsScopeOf,
  expandDay,
  formatDuration,
  formatRange,
  type Activity,
  type LocalDate,
  type Occurrence,
  type ScheduleRule,
} from '@scheduler/core';
import { useMemo } from 'react';
import { useActivities, useScheduleSource } from '@/hooks';
import { describeWeekdays } from '@/ui';

export function describeRepeat(rule: ScheduleRule): string {
  const every = rule.interval > 1 ? `Every ${rule.interval} ` : 'Every ';

  switch (rule.freq) {
    case 'none':
      return 'Does not repeat';
    case 'daily':
      return rule.interval > 1 ? `${every}days` : 'Every day';
    case 'weekly': {
      const mask = rule.byWeekday ?? 0;
      const suffix = mask ? ` · ${describeWeekdays(mask)}` : '';
      return `${rule.interval > 1 ? `${every}weeks` : 'Every week'}${suffix}`;
    }
    case 'monthly':
      return rule.interval > 1 ? `${every}months` : 'Every month';
  }
}

export interface EventDetail {
  rule: ScheduleRule;
  activity: Activity | undefined;
  occurrence: Occurrence | null;
  title: string;
  range: string;
  duration: string;
  repeat: string;
  /** The day being looked at: what a checklist tick is recorded against. */
  date: LocalDate;
  /** The day the note and checklist belong to, or null when the series shares them. */
  scope: LocalDate | null;
  notes: string;
}

export function useEventDetail(ruleId: string, date: LocalDate | undefined): EventDetail | null {
  const { rules, overrides } = useScheduleSource();
  const { byId } = useActivities();

  return useMemo(() => {
    const rule = rules.find((candidate) => candidate.id === ruleId);
    if (!rule) return null;

    const occurrence = date
      ? (expandDay([rule], overrides, date).find((item) => item.ruleId === ruleId) ??
         expandDay([rule], overrides, addDays(date, -1)).find((item) => item.ruleId === ruleId) ??
         null)
      : null;

    const activity = byId.get(occurrence?.activityId ?? rule.activityId);
    const startMinute = occurrence?.startMinute ?? rule.startMinute;
    const durationMin = occurrence?.durationMin ?? rule.durationMin;
    const viewed = date ?? occurrence?.date ?? rule.startDate;
    const scope = detailsScopeOf(rule, viewed);

    return {
      rule,
      activity,
      occurrence,
      title: occurrence?.title ?? rule.title ?? activity?.name ?? 'Untitled',
      range: formatRange(startMinute, startMinute + durationMin),
      duration: formatDuration(durationMin),
      repeat: describeRepeat(rule),
      date: viewed,
      scope,
      notes: (scope ? occurrence?.notes : rule.notes) ?? '',
    };
  }, [rules, overrides, byId, ruleId, date]);
}
