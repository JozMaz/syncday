import {
  WEEKDAY_MASK_ALL,
  WEEKDAY_MASK_WEEKDAYS,
  WEEKDAY_MASK_WEEKEND,
  type Weekday,
} from '@scheduler/core';
import { t } from '@/i18n';

export const SHORT_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const LONG_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function weekOrder(weekStart: Weekday): Weekday[] {
  return Array.from({ length: 7 }, (_, index) => ((weekStart + index) % 7) as Weekday);
}

/** "Every day", "Weekdays", or the days themselves: "Mon, Wed, Fri". */
export function describeWeekdays(mask: number, weekStart: Weekday = 1): string {
  if (mask === WEEKDAY_MASK_ALL) return t('days.everyDay');
  if (mask === WEEKDAY_MASK_WEEKDAYS) return t('days.weekdays');
  if (mask === WEEKDAY_MASK_WEEKEND) return t('days.weekends');
  return weekOrder(weekStart)
    .filter((day) => (mask & (1 << day)) !== 0)
    .map((day) => SHORT_NAMES[day])
    .join(', ');
}
