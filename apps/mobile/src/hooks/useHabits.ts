import {
  addDays,
  currentStreak,
  dailyTotals,
  isGoalMet,
  isHabitDue,
  isMyHabit,
  logsBy,
  progressOf,
  type Habit,
  type HabitLog,
  type LocalDate,
} from '@scheduler/core';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { activeHabitsQuery, habitLogsSinceQuery, toHabit, toHabitLog } from '@/db';
import { useViewerId } from '@/sync';

/** Far enough back for a streak or a quarter's history, short enough to stay cheap. */
export const HABIT_HISTORY_DAYS = 120;

export function useHabits(): Habit[] {
  const { data } = useLiveQuery(activeHabitsQuery);
  return useMemo(() => (data ?? []).map(toHabit).filter((habit) => !habit.isArchived), [data]);
}

export function useHabitLogs(today: LocalDate): HabitLog[] {
  const since = addDays(today, -HABIT_HISTORY_DAYS);
  const { data } = useLiveQuery(habitLogsSinceQuery(since), [since]);
  return useMemo(() => (data ?? []).map(toHabitLog), [data]);
}

export interface HabitDay {
  habit: Habit;
  total: number;
  progress: number;
  met: boolean;
  streak: number;
  /** Whether today is one of the days it is set for. */
  due: boolean;
  totals: ReadonlyMap<LocalDate, number>;
}

/** The viewer's own goals for the day, counted from their own logs only. */
export function useHabitDay(today: LocalDate): HabitDay[] {
  const habits = useHabits();
  const logs = useHabitLogs(today);
  const viewerId = useViewerId();

  return useMemo(() => {
    const mine = logsBy(logs, viewerId);
    return habits
      .filter((habit) => isMyHabit(habit, viewerId))
      .map((habit) => {
        const totals = dailyTotals(mine, habit.id);
        const total = totals.get(today) ?? 0;
        return {
          habit,
          total,
          progress: progressOf(habit, total),
          met: isGoalMet(habit, total),
          streak: currentStreak(habit, totals, today),
          due: isHabitDue(habit, today),
          totals,
        };
      });
  }, [habits, logs, today, viewerId]);
}
