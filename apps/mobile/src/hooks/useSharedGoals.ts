import { canEditHabit, memberProgress, type Habit, type LocalDate, type MemberProgress } from '@scheduler/core';
import { useMemo } from 'react';
import { useViewerId } from '@/sync';
import { useGroups } from './useGroups';
import { useHabitLogs, useHabits } from './useHabits';

export interface SharedGoal {
  habit: Habit;
  people: MemberProgress[];
}

/** Group goals the viewer set or may manage, with how each person is doing today. */
export function useSharedGoals(today: LocalDate): SharedGoal[] {
  const habits = useHabits();
  const logs = useHabitLogs(today);
  const viewerId = useViewerId();
  const { access, members } = useGroups();

  return useMemo(
    () =>
      habits
        .filter((habit) => habit.groupId && canEditHabit(habit, viewerId, access(habit.groupId)))
        .map((habit) => ({
          habit,
          people: memberProgress(
            habit,
            members.filter((m) => m.groupId === habit.groupId && m.userId !== viewerId).map((m) => m.userId),
            logs,
            today,
          ),
        }))
        .filter((goal) => goal.people.length > 0),
    [habits, logs, viewerId, access, members, today],
  );
}
