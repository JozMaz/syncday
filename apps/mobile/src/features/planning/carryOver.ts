import {
  minuteOfDayIn,
  planRollover,
  todayIn,
  unfinishedOn,
  type LocalDate,
} from '@scheduler/core';
import { duplicateRuleOnDate, markOccurrence, updateRule } from '@/db';
import { loadDays } from './loadDays';

/**
 * Moves unfinished events from one day to another: the original is marked
 * missed so the day keeps an honest record, and a one-off copy lands in the
 * first free stretch of the target day. Only events already over are moved.
 */
export async function carryOver(from: LocalDate, to: LocalDate, timeZone: string) {
  const now = new Date();
  const today = todayIn(timeZone, now);
  const nowMinute = minuteOfDayIn(timeZone, now);
  const { days, marks } = await loadDays(from, to);

  const over = (end: number) => from < today || end <= nowMinute;
  const items = unfinishedOn(days.get(from) ?? [], marks).filter((segment) =>
    over(segment.endMinute),
  );
  const slots = planRollover(items, days.get(to) ?? [], {
    notBefore: to === today ? nowMinute : 0,
  });

  for (const { segment, startMinute } of slots) {
    await markOccurrence(segment.ruleId, segment.occurrenceDate, 'skipped');
    const copy = await duplicateRuleOnDate(segment.ruleId, to, null);
    if (copy) await updateRule(copy.id, { startMinute });
  }
  return slots.length;
}
