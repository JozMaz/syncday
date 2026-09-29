import type { Id } from '../domain';
import { canWriteEvents, type GroupAccess } from '../groups';
import type { LocalDate } from '../time';
import type { Habit, HabitLog } from './habit';
import { dailyTotals, progressOf } from './progress';

/** A habit the viewer is meant to do: their own, or one set for them or everyone. */
export function isMyHabit(habit: Habit, viewerId: Id | null): boolean {
  if (habit.groupId === null) return true;
  return habit.assigneeId === null || habit.assigneeId === viewerId;
}

/** Logging is only for the person the habit is for. */
export const canLogHabit = isMyHabit;

/** Setting the goal belongs to whoever may add events to the group, e.g. a parent. */
export function canEditHabit(habit: Habit, viewerId: Id | null, access: GroupAccess | undefined): boolean {
  if (habit.groupId === null) return habit.authorId === null || habit.authorId === viewerId;
  return access ? canWriteEvents(access) : false;
}

/** One person's logs; a log not yet stamped by the server is the viewer's own. */
export function logsBy(logs: readonly HabitLog[], userId: Id | null): HabitLog[] {
  return logs.filter((log) => log.authorId === null || log.authorId === userId);
}

export interface MemberProgress {
  userId: Id;
  total: number;
  progress: number;
}

/** How each person a shared goal is for is doing on one day. */
export function memberProgress(
  habit: Habit,
  memberIds: readonly Id[],
  logs: readonly HabitLog[],
  date: LocalDate,
): MemberProgress[] {
  const people = habit.assigneeId ? [habit.assigneeId] : memberIds;
  return people.map((userId) => {
    const own = logs.filter((log) => log.authorId === userId);
    const total = dailyTotals(own, habit.id).get(date) ?? 0;
    return { userId, total, progress: progressOf(habit, total) };
  });
}
