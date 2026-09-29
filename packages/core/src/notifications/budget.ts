import { SCHEDULE_BUDGET, type NotificationKind, type PlannedNotification } from './plan';

/**
 * Slots reserved for everything that is not an event reminder. Events take
 * whatever is left, including any reserved slot that went unused, so a person
 * who tracks no habits loses nothing.
 */
export const RESERVED_SLOTS: Record<Exclude<NotificationKind, 'event'>, number> = {
  habit: 8,
  digest: 2,
  focus: 2,
};

const byTime = (a: PlannedNotification, b: PlannedNotification) =>
  a.fireAt.getTime() - b.fireAt.getTime();

export function mergePlans(
  plans: Partial<Record<NotificationKind, PlannedNotification[]>>,
  total = SCHEDULE_BUDGET,
): PlannedNotification[] {
  const reserved = (Object.keys(RESERVED_SLOTS) as (keyof typeof RESERVED_SLOTS)[]).flatMap(
    (kind) => [...(plans[kind] ?? [])].sort(byTime).slice(0, RESERVED_SLOTS[kind]),
  );
  const kept = reserved.sort(byTime).slice(0, total);
  const events = [...(plans.event ?? [])].sort(byTime).slice(0, total - kept.length);
  return [...kept, ...events].sort(byTime);
}
