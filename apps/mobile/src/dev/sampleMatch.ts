import type { ScheduleRule } from '@scheduler/core';
import { minutesOf } from './sampleDays';
import { SAMPLE_GROUPS } from './sampleGroups';
import { SAMPLE_WEEK } from './sampleWeek';

export const SAMPLE_GROUP_NAMES: ReadonlySet<string> = new Set(Object.values(SAMPLE_GROUPS));

/**
 * Whether a personal rule is one the sample week made: same activity, time,
 * length, repeat and title. Lets removal find sample data even when the list
 * of what was seeded is gone or was overwritten by a second run.
 */
export function isSampleRule(rule: ScheduleRule, activityName: string | undefined): boolean {
  return SAMPLE_WEEK.some(
    (event) =>
      event.activity === activityName &&
      minutesOf(event.start) === rule.startMinute &&
      event.minutes === rule.durationMin &&
      event.freq === rule.freq &&
      (event.title ?? null) === rule.title,
  );
}
