import { addDays, compareLocalDate, type LocalDate } from '../time';
import type { Habit } from './habit';
import { isGoalMet, type DailyTotals } from './progress';

const metOn = (habit: Pick<Habit, 'target'>, totals: DailyTotals, date: LocalDate) =>
  isGoalMet(habit, totals.get(date) ?? 0);

/**
 * Days in a row the goal was met, up to today. Today still being in progress
 * does not break the run; it only adds to it once met.
 */
export function currentStreak(
  habit: Pick<Habit, 'target'>,
  totals: DailyTotals,
  today: LocalDate,
): number {
  let day = metOn(habit, totals, today) ? today : addDays(today, -1);
  let count = 0;
  while (metOn(habit, totals, day)) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}

export function bestStreak(habit: Pick<Habit, 'target'>, totals: DailyTotals): number {
  const met = [...totals.keys()]
    .filter((date) => metOn(habit, totals, date))
    .sort(compareLocalDate);

  let best = 0;
  let run = 0;
  let previous: LocalDate | null = null;
  for (const date of met) {
    run = previous !== null && addDays(previous, 1) === date ? run + 1 : 1;
    best = Math.max(best, run);
    previous = date;
  }
  return best;
}
