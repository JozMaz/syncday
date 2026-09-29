import type { Id } from '../domain';
import type { LocalDate } from '../time';
import type { Habit, HabitLog } from './habit';

/** Daily totals for one habit, keyed by date. */
export type DailyTotals = ReadonlyMap<LocalDate, number>;

export function dailyTotals(logs: readonly HabitLog[], habitId: Id): Map<LocalDate, number> {
  const totals = new Map<LocalDate, number>();
  for (const log of logs) {
    if (log.deletedAt || log.habitId !== habitId) continue;
    totals.set(log.date, (totals.get(log.date) ?? 0) + log.amount);
  }
  return totals;
}

export function progressOf(habit: Pick<Habit, 'target'>, total: number): number {
  if (habit.target <= 0) return 0;
  return Math.min(1, Math.max(0, total / habit.target));
}

export function isGoalMet(habit: Pick<Habit, 'target'>, total: number): boolean {
  return total >= habit.target;
}

/** The latest minute anything was logged on a day, or null for none yet. */
export function lastLogMinute(
  logs: readonly HabitLog[],
  habitId: Id,
  date: LocalDate,
): number | null {
  let last: number | null = null;
  for (const log of logs) {
    if (log.deletedAt || log.habitId !== habitId || log.date !== date) continue;
    if (last === null || log.minute > last) last = log.minute;
  }
  return last;
}
