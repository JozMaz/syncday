import type { ScheduleRule } from '../domain';
import {
  compareLocalDate,
  diffDays,
  diffMonths,
  maskHasWeekday,
  parseLocalDate,
  startOfIsoWeek,
  weekdayOf,
  type LocalDate,
} from '../time';

function withinBounds(rule: ScheduleRule, date: LocalDate): boolean {
  if (compareLocalDate(date, rule.startDate) < 0) return false;
  if (rule.untilDate && compareLocalDate(date, rule.untilDate) > 0) return false;
  return true;
}

function matchesDaily(rule: ScheduleRule, date: LocalDate): boolean {
  return diffDays(rule.startDate, date) % rule.interval === 0;
}

function matchesWeekly(rule: ScheduleRule, date: LocalDate): boolean {
  const mask = rule.byWeekday ?? 1 << weekdayOf(rule.startDate);
  if (!maskHasWeekday(mask, weekdayOf(date))) return false;
  const weeks = diffDays(startOfIsoWeek(rule.startDate), startOfIsoWeek(date)) / 7;
  return weeks % rule.interval === 0;
}

/**
 * A monthly rule on the 31st simply produces nothing in shorter months, which
 * matches RFC 5545 rather than silently sliding to the 1st.
 */
function matchesMonthly(rule: ScheduleRule, date: LocalDate): boolean {
  const targetDay = rule.byMonthDay ?? parseLocalDate(rule.startDate).day;
  if (parseLocalDate(date).day !== targetDay) return false;
  return diffMonths(rule.startDate, date) % rule.interval === 0;
}

export function ruleOccursOn(rule: ScheduleRule, date: LocalDate): boolean {
  if (rule.deletedAt) return false;
  if (!withinBounds(rule, date)) return false;

  switch (rule.freq) {
    case 'none':
      return date === rule.startDate;
    case 'daily':
      return matchesDaily(rule, date);
    case 'weekly':
      return matchesWeekly(rule, date);
    case 'monthly':
      return matchesMonthly(rule, date);
  }
}
