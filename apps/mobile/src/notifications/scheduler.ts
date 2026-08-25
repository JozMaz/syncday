import {
  SCHEDULE_BUDGET,
  addDays,
  expandRules,
  planFingerprint,
  planNotifications,
  todayIn,
  type Activity,
  type Id,
  type PlannedNotification,
} from '@scheduler/core';
import * as Notifications from 'expo-notifications';
import Storage from 'expo-sqlite/kv-store';
import {
  activeActivitiesQuery,
  activeOverridesQuery,
  activeRemindersQuery,
  activeRulesQuery,
  settingsQuery,
  toActivity,
  toOverride,
  toRule,
  toSettings,
  FALLBACK_SETTINGS,
} from '@/db';
import { hasNotificationPermission, requestNotificationPermission } from './permissions';

const FINGERPRINT_KEY = 'notifications.fingerprint';
const HORIZON_DAYS = 7;

async function loadPlan(now: Date): Promise<PlannedNotification[]> {
  const [rules, overrides, reminders, activities, settingsRows] = await Promise.all([
    activeRulesQuery,
    activeOverridesQuery,
    activeRemindersQuery,
    activeActivitiesQuery,
    settingsQuery.limit(1),
  ]);

  const settings = settingsRows[0] ? toSettings(settingsRows[0]) : FALLBACK_SETTINGS;
  const from = todayIn(settings.timeZone, now);
  const activityIndex = new Map<Id, Activity>(
    activities.map((row) => {
      const activity = toActivity(row);
      return [activity.id, activity];
    }),
  );

  return planNotifications({
    occurrences: expandRules(rules.map(toRule), overrides.map(toOverride), {
      from,
      to: addDays(from, HORIZON_DAYS),
    }),
    reminders,
    activities: activityIndex,
    defaultReminders: settings.defaultReminders,
    quietHours: settings.quietHours,
    timeZone: settings.timeZone,
    now,
    budget: SCHEDULE_BUDGET,
  });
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

  await Notifications.cancelAllScheduledNotificationsAsync();

  for (const item of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: item.id,
      content: {
        title: item.title,
        body: item.body,
        data: { ruleId: item.ruleId, occurrenceKey: item.occurrenceKey },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: item.fireAt },
    });
  }

  await Storage.setItem(FINGERPRINT_KEY, fingerprint);
  return { scheduled: plan.length, skipped: false };
}

export async function clearNotificationFingerprint() {
  await Storage.removeItem(FINGERPRINT_KEY);
}
