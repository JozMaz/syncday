import { formatStep, habitCategoryId, type Habit } from '@scheduler/core';
import * as Notifications from 'expo-notifications';

export const LOG_ACTION = 'log';
export const CARRY_ACTION = 'carry';
export const REVIEW_CATEGORY = 'digest.review';

const registered = new Set<string>();

/**
 * One category per glass size, since the button reads "+250 ml". The button
 * logs without opening the app; iOS wakes it in the background to do so.
 */
export async function ensureHabitCategories(habits: readonly Habit[]) {
  for (const habit of habits) {
    const id = habitCategoryId(habit);
    if (registered.has(id)) continue;

    const title = habit.kind === 'check' ? 'Done' : formatStep(habit.step, habit.unit);
    await Notifications.setNotificationCategoryAsync(id, [
      { identifier: LOG_ACTION, buttonTitle: title, options: { opensAppToForeground: false } },
    ]);
    registered.add(id);
  }
}

/** The evening review can move today's leftovers to tomorrow without opening the app. */
export async function ensureDigestCategories() {
  if (registered.has(REVIEW_CATEGORY)) return;
  await Notifications.setNotificationCategoryAsync(REVIEW_CATEGORY, [
    {
      identifier: CARRY_ACTION,
      buttonTitle: 'Move unfinished to tomorrow',
      options: { opensAppToForeground: false },
    },
  ]);
  registered.add(REVIEW_CATEGORY);
}
