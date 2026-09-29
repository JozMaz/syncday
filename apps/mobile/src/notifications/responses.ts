import { addDays, minuteOfDayIn, todayIn } from '@scheduler/core';
import * as Notifications from 'expo-notifications';
import { kv } from '@/storage/kv';
import { findHabit, logHabit } from '@/db';
import { carryOver } from '@/features/planning/carryOver';
import { CARRY_ACTION, LOG_ACTION } from './categories';
import { loadSettings } from './loadSettings';
import { syncNotifications } from './scheduler';

/**
 * The listener and the launch check can both see the same response, and iOS
 * hands the last one back on every launch, so each is logged once only.
 */
const HANDLED_KEY = 'notifications.lastHandled';

const ACTIONS = new Set([LOG_ACTION, CARRY_ACTION]);

/**
 * A habit reminder's button logs the amount it offered; the evening review's
 * moves today's leftovers on. Either way the plan is redone afterwards.
 */
async function handleResponse(response: Notifications.NotificationResponse) {
  if (!ACTIONS.has(response.actionIdentifier)) return;

  const request = response.notification.request;
  const key = `${request.identifier}@${response.notification.date}`;
  if (kv.get(HANDLED_KEY) === key) return;
  kv.set(HANDLED_KEY, key);
  Notifications.clearLastNotificationResponse();

  const data = request.content.data as { habitId?: string; amount?: string; date?: string };
  const settings = await loadSettings();

  if (response.actionIdentifier === CARRY_ACTION) {
    if (data.date) await carryOver(data.date, addDays(data.date, 1), settings.timeZone);
    await syncNotifications();
    return;
  }

  const { habitId, amount } = data;
  if (!habitId || !amount) return;
  const habit = await findHabit(habitId);
  if (!habit) return;
  const now = new Date();
  await logHabit(
    habit,
    todayIn(settings.timeZone, now),
    minuteOfDayIn(settings.timeZone, now),
    Number(amount),
  );
  await syncNotifications();
}

/**
 * Registered at module load rather than in a component: a lock-screen action
 * wakes the app in the background, where no screen ever mounts.
 */
Notifications.addNotificationResponseReceivedListener((response) => {
  void handleResponse(response);
});

export async function handleLaunchResponse() {
  const response = await Notifications.getLastNotificationResponseAsync();
  if (response) await handleResponse(response);
}
