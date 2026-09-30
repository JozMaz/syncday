import { maskHasWeekday, weekdayOf, type LocalDate } from '../time';
import type { Habit } from './habit';

/** A habit with no days left set would never come round, so it counts as every day. */
export function isHabitDue(habit: Pick<Habit, 'byWeekday'>, date: LocalDate): boolean {
  const mask = habit.byWeekday;
  if (!mask) return true;
  return maskHasWeekday(mask, weekdayOf(date));
}
