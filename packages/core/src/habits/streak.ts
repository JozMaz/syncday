import { addDays, compareLocalDate, type LocalDate } from '../time';
import type { Habit } from './habit';
import { isGoalMet, type DailyTotals } from './progress';
import { isHabitDue } from './schedule';

type StreakHabit = Pick<Habit, 'target' | 'byWeekday'>;

const metOn = (habit: StreakHabit, totals: DailyTotals, date: LocalDate) =>
  isGoalMet(habit, totals.get(date) ?? 0);

function previousDueDay(habit: StreakHabit, date: LocalDate): LocalDate {
  let day = addDays(date, -1);
  while (!isHabitDue(habit, day)) day = addDays(day, -1);
  return day;
}

/**
 * Due days in a row the goal was met, up to today. Days the habit is not set
 * for are passed over rather than breaking the run, and today still being in
 * progress does not break it either; it only adds to it once met.
 */
export function currentStreak(habit: StreakHabit, totals: DailyTotals, today: LocalDate): number {
  let day = isHabitDue(habit, today) && metOn(habit, totals, today) ? today : previousDueDay(habit, today);
  let count = 0;
  while (metOn(habit, totals, day)) {
    count += 1;
    day = previousDueDay(habit, day);
  }
  return count;
}

export function bestStreak(habit: StreakHabit, totals: DailyTotals): number {
  const met = [...totals.keys()]
    .filter((date) => isHabitDue(habit, date) && metOn(habit, totals, date))
    .sort(compareLocalDate);

  let best = 0;
  let run = 0;
  let previous: LocalDate | null = null;
  for (const date of met) {
    run = previous !== null && previousDueDay(habit, date) === previous ? run + 1 : 1;
    best = Math.max(best, run);
    previous = date;
  }
  return best;
}
