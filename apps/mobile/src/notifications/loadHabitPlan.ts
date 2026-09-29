import {
  addDays,
  isFeatureAllowed,
  isMyHabit,
  logsBy,
  planHabitReminders,
  todayIn,
  type Habit,
  type PlannedNotification,
  type UserSettings,
} from '@scheduler/core';
import { activeGroupsQuery, activeHabitsQuery, habitLogsSinceQuery, toHabit, toHabitLog } from '@/db';
import { currentPlan } from '@/entitlements/currentPlan';
import { readAccount } from '@/sync/session';

export async function loadHabits(): Promise<Habit[]> {
  return (await activeHabitsQuery).map(toHabit);
}

/**
 * Reminders for the viewer's own goals only. A personal goal needs the viewer's
 * Pro; a shared one is covered by the group owner's, so a child's phone still
 * nudges them about the water their parent set.
 */
export async function loadHabitPlan(
  now: Date,
  settings: UserSettings,
  habits: Habit[],
): Promise<PlannedNotification[]> {
  const viewerId = (await readAccount())?.id ?? null;
  const proGroups = new Set(
    (await activeGroupsQuery).filter((row) => row.ownerPlan === 'pro').map((row) => row.id),
  );
  const personalAllowed = isFeatureAllowed(currentPlan(), 'habits');

  const due = habits.filter(
    (habit) =>
      isMyHabit(habit, viewerId) &&
      (habit.groupId ? proGroups.has(habit.groupId) : personalAllowed),
  );
  if (due.length === 0) return [];

  const today = todayIn(settings.timeZone, now);
  const logs = (await habitLogsSinceQuery(addDays(today, -1))).map(toHabitLog);

  return planHabitReminders({
    habits: due,
    logs: logsBy(logs, viewerId),
    now,
    timeZone: settings.timeZone,
    quietHours: settings.quietHours,
  });
}
