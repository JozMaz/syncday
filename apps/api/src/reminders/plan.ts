import { z } from 'zod';
import { deviceToken } from '../lib/deviceToken';

/** iOS holds 64 pending notifications, and the app never plans more than that. */
export const MAX_REMINDERS = 64;

/** A reminder sent this late is no longer worth showing. */
export const STALE_AFTER_MS = 15 * 60_000;

/** How long APNs holds a reminder for a phone that is offline when it is sent. */
export const EXPIRE_AFTER_MS = 30 * 60_000;

/** An alarm that wakes a moment early still sends what it woke for. */
const EARLY_TOLERANCE_MS = 1_000;

const reminder = z.object({
  fireAt: z.number().int().positive(),
  /**
   * The phone shows one notification per slot: each push carries it as its
   * collapse id, so a newer one replaces the last instead of piling up.
   */
  slot: z.string().regex(/^[A-Za-z0-9:._-]{1,64}$/),
  thread: z.string().regex(/^[a-z]{1,32}$/),
  category: z.string().max(64).optional(),
  title: z.string().max(300),
  body: z.string().max(1000),
  data: z
    .record(z.string().max(64), z.string().max(200))
    .refine((data) => Object.keys(data).length <= 12),
});

export const reminderPlanBody = z.object({
  token: deviceToken,
  /** The id the app signed in with, so a session that ends silences the device. */
  deviceId: z.string().min(1).max(64),
  reminders: z.array(reminder).max(MAX_REMINDERS),
});

export type Reminder = z.infer<typeof reminder>;

export interface ReminderPlan {
  userId: string;
  deviceId: string;
  token: string;
  reminders: Reminder[];
}

/**
 * What an alarm at `now` should send, and what waits for a later one. Of
 * several due in one slot only the newest is sent, since it would replace the
 * others on the phone anyway; ones long overdue are dropped.
 */
export function splitDue(reminders: Reminder[], now: number): { due: Reminder[]; later: Reminder[] } {
  const isDue = (item: Reminder) => item.fireAt <= now + EARLY_TOLERANCE_MS;
  const newest = new Map<string, Reminder>();
  for (const item of reminders.filter(isDue).sort((a, b) => a.fireAt - b.fireAt)) {
    if (item.fireAt > now - STALE_AFTER_MS) newest.set(item.slot, item);
  }
  return { due: [...newest.values()], later: reminders.filter((item) => !isDue(item)) };
}

export function nextAlarm(reminders: Reminder[]): number | null {
  return reminders.length === 0 ? null : Math.min(...reminders.map((item) => item.fireAt));
}
