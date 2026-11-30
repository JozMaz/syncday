import { eq } from 'drizzle-orm';
import { z } from 'zod';
import type { Database } from '../db/client';
import { appConfig } from '../db/schema';

export const EVENT_REMINDER_KEY = 'eventReminder';
export const MAX_TEMPLATE = 120;

/** A language left empty keeps the app's own wording in that language. */
const template = z.object({
  en: z.string().trim().max(MAX_TEMPLATE).default(''),
  cs: z.string().trim().max(MAX_TEMPLATE).default(''),
  pl: z.string().trim().max(MAX_TEMPLATE).default(''),
});

/**
 * The words of an event reminder, part by part. Each is a template the phone
 * fills in: `{title}` the event, `{countdown}` "Starts in 10 min", `{time}` a
 * start time, `{names}` events starting alongside, `{next}` what follows.
 */
export const eventReminderTextsSchema = z.object({
  /** The notification's title: `{title}`. */
  title: template,
  /** The first line: `{countdown}` and `{time}`. */
  countdown: template,
  /** Another reminder due at the same moment: `{title}` and `{countdown}`. */
  other: template,
  /** Events starting together with it: `{names}`. */
  alongside: template,
  /** What comes after: `{next}` and `{time}`. */
  next: template,
});

export type EventReminderTexts = z.infer<typeof eventReminderTextsSchema>;

const EMPTY = { en: '', cs: '', pl: '' };

/** Nothing set: every phone words its reminders exactly as it always has. */
export const EVENT_REMINDER_DEFAULT: EventReminderTexts = {
  title: EMPTY,
  countdown: EMPTY,
  other: EMPTY,
  alongside: EMPTY,
  next: EMPTY,
};

export async function readEventReminderTexts(db: Database): Promise<EventReminderTexts> {
  const [row] = await db.select({ value: appConfig.value }).from(appConfig).where(eq(appConfig.key, EVENT_REMINDER_KEY));
  const parsed = eventReminderTextsSchema.safeParse(row?.value);
  return parsed.success ? parsed.data : EVENT_REMINDER_DEFAULT;
}

export async function writeEventReminderTexts(db: Database, value: EventReminderTexts, adminId: string): Promise<void> {
  const now = new Date();
  await db
    .insert(appConfig)
    .values({ key: EVENT_REMINDER_KEY, value, updatedBy: adminId, updatedAt: now })
    .onConflictDoUpdate({ target: appConfig.key, set: { value, updatedBy: adminId, updatedAt: now } });
}
