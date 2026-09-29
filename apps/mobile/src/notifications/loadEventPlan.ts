import {
  SCHEDULE_BUDGET,
  addDays,
  expandRules,
  inQuietHours,
  minuteOfDayIn,
  planNotifications,
  todayIn,
  type Activity,
  type Id,
  type PlannedNotification,
  type UserSettings,
} from '@scheduler/core';
import {
  activeActivitiesQuery,
  activeGroupsQuery,
  activeOverridesQuery,
  activeRemindersQuery,
  activeRulesQuery,
  toActivity,
  toOverride,
  toRule,
} from '@/db';
import { readAccount } from '@/sync/session';

const HORIZON_DAYS = 7;

export async function loadEventPlan(
  now: Date,
  settings: UserSettings,
): Promise<PlannedNotification[]> {
  const [rules, overrides, reminders, activities] = await Promise.all([
    activeRulesQuery,
    activeOverridesQuery,
    activeRemindersQuery,
    activeActivitiesQuery,
  ]);

  const from = todayIn(settings.timeZone, now);
  const activityIndex = new Map<Id, Activity>(
    activities.map((row) => {
      const activity = toActivity(row);
      return [activity.id, activity];
    }),
  );

  // A shift assigned to someone else is theirs to be reminded of, not mine.
  const viewerId = (await readAccount())?.id ?? null;
  const occurrences = expandRules(rules.map(toRule), overrides.map(toOverride), {
    from,
    to: addDays(from, HORIZON_DAYS),
  }).filter((occurrence) => !occurrence.assigneeId || occurrence.assigneeId === viewerId);

  const planned = planNotifications({
    occurrences,
    reminders,
    activities: activityIndex,
    defaultReminders: settings.defaultReminders,
    quietHours: settings.quietHours,
    timeZone: settings.timeZone,
    now,
    budget: SCHEDULE_BUDGET,
  });

  // A group with working hours keeps its reminders inside them.
  const groupOf = new Map(rules.map((rule) => [rule.id, rule.groupId]));
  const hours = new Map(
    (await activeGroupsQuery)
      .filter((group) => group.workFrom !== null && group.workTo !== null)
      .map((group) => [group.id, { enabled: true, fromMinute: group.workTo!, toMinute: group.workFrom! }]),
  );
  return planned.filter((note) => {
    const offHours = hours.get(groupOf.get(note.data.ruleId ?? '') ?? '');
    return !offHours || !inQuietHours(minuteOfDayIn(settings.timeZone, note.fireAt), offHours);
  });
}
