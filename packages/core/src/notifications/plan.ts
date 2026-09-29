import type { Activity, DefaultReminder, Id, Occurrence, QuietHours, Reminder } from '../domain';
import { formatMinutes, toInstant } from '../time';
import { inQuietHours } from './quiet';

export const IOS_PENDING_LIMIT = 64;

/** Headroom under the OS cap, which the system also draws from. */
export const SCHEDULE_BUDGET = 50;

export type NotificationKind = 'event' | 'habit' | 'digest' | 'focus';

export interface PlannedNotification {
  id: string;
  kind: NotificationKind;
  fireAt: Date;
  title: string;
  body: string;
  /** Picks the action buttons iOS shows under the notification. */
  categoryId?: string;
  /** Handed back when the notification is tapped or one of its actions is chosen. */
  data: Record<string, string>;
}

export interface PlanInput {
  occurrences: Occurrence[];
  reminders: Reminder[];
  activities: Map<Id, Activity>;
  defaultReminders: DefaultReminder[];
  quietHours: QuietHours;
  timeZone: string;
  now: Date;
  budget?: number;
}

function groupReminders(reminders: Reminder[]): Map<Id, Reminder[]> {
  const byRule = new Map<Id, Reminder[]>();
  for (const reminder of reminders) {
    if (reminder.deletedAt || !reminder.enabled) continue;
    const list = byRule.get(reminder.ruleId) ?? [];
    list.push(reminder);
    byRule.set(reminder.ruleId, list);
  }
  return byRule;
}

function describe(offsetMin: number, anchor: 'start' | 'end'): string {
  const magnitude = Math.abs(offsetMin);
  const unit = magnitude >= 60 ? `${Math.round(magnitude / 60)} h` : `${magnitude} min`;
  if (offsetMin === 0) return anchor === 'start' ? 'Starting now' : 'Ending now';
  if (offsetMin < 0) return anchor === 'start' ? `Starts in ${unit}` : `Ends in ${unit}`;
  return anchor === 'start' ? `Started ${unit} ago` : `Ended ${unit} ago`;
}

export function planNotifications(input: PlanInput): PlannedNotification[] {
  const { occurrences, activities, defaultReminders, quietHours, timeZone, now } = input;
  const budget = input.budget ?? SCHEDULE_BUDGET;
  const remindersByRule = groupReminders(input.reminders);
  const planned: PlannedNotification[] = [];

  for (const occurrence of occurrences) {
    const activity = activities.get(occurrence.activityId);
    if (!activity || activity.deletedAt) continue;

    const rules = remindersByRule.get(occurrence.ruleId);
    const specs: DefaultReminder[] = rules
      ? rules.map(({ anchor, offsetMin }) => ({ anchor, offsetMin }))
      : defaultReminders;

    for (const spec of specs) {
      const anchorMinute =
        spec.anchor === 'start'
          ? occurrence.startMinute
          : occurrence.startMinute + occurrence.durationMin;
      const fireMinute = anchorMinute + spec.offsetMin;
      if (inQuietHours(fireMinute, quietHours)) continue;

      const fireAt = toInstant(occurrence.date, fireMinute, timeZone);
      if (fireAt.getTime() <= now.getTime()) continue;

      planned.push({
        id: `${occurrence.key}:${spec.anchor}:${spec.offsetMin}`,
        kind: 'event',
        data: {
          ruleId: occurrence.ruleId,
          occurrenceKey: occurrence.key,
          activityId: occurrence.activityId,
        },
        fireAt,
        title: occurrence.title ?? activity.name,
        body: `${describe(spec.offsetMin, spec.anchor)} · ${formatMinutes(occurrence.startMinute)}`,
      });
    }
  }

  return planned
    .sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime())
    .slice(0, budget);
}

/**
 * Lets the scheduler skip a rewrite when nothing changed, which otherwise
 * happens on every foreground.
 */
export function planFingerprint(plan: PlannedNotification[]): string {
  let hash = 0x811c9dc5;
  for (const item of plan) {
    for (const char of `${item.id}@${item.fireAt.getTime()}|`) {
      hash ^= char.charCodeAt(0);
      hash = Math.imul(hash, 0x01000193);
    }
  }
  return (hash >>> 0).toString(16);
}
