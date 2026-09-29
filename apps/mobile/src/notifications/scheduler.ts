import { mergePlans, planFingerprint } from '@scheduler/core';
import * as Notifications from 'expo-notifications';
import Storage from 'expo-sqlite/kv-store';
import { ensureDigestCategories, ensureHabitCategories } from './categories';
import { CHANNEL_FOR, ensureChannels } from './channels';
import { loadDigestPlan } from './loadDigestPlan';
import { loadEventPlan } from './loadEventPlan';
import { loadFocusPlan } from './loadFocusPlan';
import { loadHabitPlan, loadHabits } from './loadHabitPlan';
import { loadSettings } from './loadSettings';
import { hasNotificationPermission, requestNotificationPermission } from './permissions';

const FINGERPRINT_KEY = 'notifications.fingerprint';

async function loadPlan(now: Date) {
  const settings = await loadSettings();
  const habits = await loadHabits();
  const [event, habit, digest] = await Promise.all([
    loadEventPlan(now, settings),
    loadHabitPlan(now, settings, habits),
    loadDigestPlan(now, settings),
  ]);
  await ensureHabitCategories(habits);
  await ensureDigestCategories();
  return mergePlans({ event, habit, digest, focus: loadFocusPlan(now) });
}

export interface SyncResult {
  scheduled: number;
  skipped: boolean;
}

/**
 * iOS keeps at most 64 pending local notifications, so the plan is a rolling
 * window over the nearest moments rather than every future occurrence.
 */
export interface SyncOptions {
  now?: Date;
  requestPermission?: boolean;
}

export async function syncNotifications(options: SyncOptions = {}): Promise<SyncResult> {
  const { now = new Date(), requestPermission = false } = options;
  const allowed = requestPermission
    ? await requestNotificationPermission()
    : await hasNotificationPermission();
  if (!allowed) return { scheduled: 0, skipped: true };

  const plan = await loadPlan(now);
  const fingerprint = planFingerprint(plan);

  if ((await Storage.getItem(FINGERPRINT_KEY)) === fingerprint) {
    return { scheduled: plan.length, skipped: true };
  }

  await ensureChannels();
  await Notifications.cancelAllScheduledNotificationsAsync();

  for (const item of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: item.id,
      content: {
        title: item.title,
        body: item.body,
        categoryIdentifier: item.categoryId,
        data: { ...item.data, kind: item.kind },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: item.fireAt,
        channelId: CHANNEL_FOR[item.kind],
      },
    });
  }

  await Storage.setItem(FINGERPRINT_KEY, fingerprint);
  return { scheduled: plan.length, skipped: false };
}

export async function clearNotificationFingerprint() {
  await Storage.removeItem(FINGERPRINT_KEY);
}
