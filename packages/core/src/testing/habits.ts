import type { Habit, HabitLog } from '../habits/habit';
import { WATER_PRESET } from '../habits/presets';

const META = { createdAt: '', updatedAt: '', deletedAt: null };

export function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    ...META,
    ...WATER_PRESET,
    id: 'water',
    sortOrder: 0,
    isArchived: false,
    groupId: null,
    authorId: null,
    assigneeId: null,
    ...overrides,
  };
}

export function makeLog(overrides: Partial<HabitLog> = {}): HabitLog {
  return {
    ...META,
    id: 'log',
    habitId: 'water',
    date: '2026-09-29',
    amount: 250,
    minute: 600,
    groupId: null,
    authorId: null,
    ...overrides,
  };
}
