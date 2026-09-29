import {
  addDays,
  isFeatureAllowed,
  planDigests,
  todayIn,
  type PlannedNotification,
  type UserSettings,
} from '@scheduler/core';
import { activeActivitiesQuery, toActivity } from '@/db';
import { currentPlan } from '@/entitlements/currentPlan';
import { loadDays } from '@/features/planning/loadDays';

export async function loadDigestPlan(
  now: Date,
  settings: UserSettings,
): Promise<PlannedNotification[]> {
  if (!isFeatureAllowed(currentPlan(), 'smartPlanning')) return [];
  if (settings.briefingMinute === null && settings.reviewMinute === null) return [];

  const today = todayIn(settings.timeZone, now);
  const [{ days, marks }, activities] = await Promise.all([
    loadDays(today, addDays(today, 1)),
    activeActivitiesQuery,
  ]);

  return planDigests({
    briefingMinute: settings.briefingMinute,
    reviewMinute: settings.reviewMinute,
    days,
    marks,
    activities: new Map(activities.map((row) => [row.id, toActivity(row)])),
    quietHours: settings.quietHours,
    now,
    timeZone: settings.timeZone,
  });
}
