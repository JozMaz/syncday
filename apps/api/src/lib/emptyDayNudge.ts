import { eq } from 'drizzle-orm';
import { z } from 'zod';
import type { Database } from '../db/client';
import { appConfig } from '../db/schema';

export const EMPTY_DAY_NUDGE_KEY = 'emptyDayNudge';
export const MAX_NUDGE_MESSAGES = 10;
export const MAX_NUDGE_TITLE = 80;
export const MAX_NUDGE_BODY = 240;

/** English is required; a language left empty falls back to it on the phone. */
const localized = (max: number) =>
  z.object({
    en: z.string().trim().min(1).max(max),
    cs: z.string().trim().max(max).default(''),
    pl: z.string().trim().max(max).default(''),
  });

const message = z.object({ title: localized(MAX_NUDGE_TITLE), body: localized(MAX_NUDGE_BODY) });

export const emptyDayNudgeSchema = z.object({
  enabled: z.boolean(),
  /** Minute of the day, in each person's own time zone. */
  minute: z.number().int().min(0).max(1439),
  /** Bit n for weekday n, Sunday being 0, as schedule rules store them. */
  weekdays: z.number().int().min(0).max(127),
  /** One a day, taken in turn, so the mornings do not all say the same. */
  messages: z.array(message).min(1).max(MAX_NUDGE_MESSAGES),
});

export type EmptyDayNudge = z.infer<typeof emptyDayNudgeSchema>;

const MONDAY_WEDNESDAY_FRIDAY = (1 << 1) | (1 << 3) | (1 << 5);

/**
 * The morning nudge for a day with nothing planned, as it stands until the
 * admin changes it. Czech speaks formally and Polish informally, as the app does.
 */
export const EMPTY_DAY_NUDGE_DEFAULT: EmptyDayNudge = {
  enabled: true,
  minute: 8 * 60,
  weekdays: MONDAY_WEDNESDAY_FRIDAY,
  messages: [
    {
      title: { en: 'Good morning ☀️', cs: 'Dobré ráno ☀️', pl: 'Dzień dobry ☀️' },
      body: {
        en: 'Your day is still a blank page. Two minutes of planning now can save you an hour later.',
        cs: 'Váš den je zatím prázdný. Dvě minuty plánování teď vám později ušetří hodinu.',
        pl: 'Twój dzień to wciąż pusta kartka. Dwie minuty planowania teraz mogą Ci później zaoszczędzić godzinę.',
      },
    },
    {
      title: { en: "What's the one thing today? 🎯", cs: 'Co je dnes to hlavní? 🎯', pl: 'Co jest dziś najważniejsze? 🎯' },
      body: {
        en: 'Nothing planned yet. Pick one thing that would make today a win and give it a time.',
        cs: 'Zatím nemáte nic naplánováno. Vyberte jednu věc, díky které bude dnešek stát za to, a dejte jí čas.',
        pl: 'Na razie nic nie masz w planach. Wybierz jedną rzecz, dzięki której dzień będzie udany, i daj jej godzinę.',
      },
    },
    {
      title: { en: 'Plan your day in 2 minutes ⏱️', cs: 'Naplánujte si den za 2 minuty ⏱️', pl: 'Zaplanuj dzień w 2 minuty ⏱️' },
      body: {
        en: 'Add what matters most and Syncday will remind you at the right time.',
        cs: 'Přidejte, na čem vám nejvíc záleží, a Syncday vám včas připomene.',
        pl: 'Dodaj to, co najważniejsze, a Syncday przypomni Ci o tym we właściwej chwili.',
      },
    },
  ],
};

/** What is stored, or the default when nothing is, or what is stored no longer reads. */
export async function readEmptyDayNudge(db: Database): Promise<EmptyDayNudge> {
  const [row] = await db.select({ value: appConfig.value }).from(appConfig).where(eq(appConfig.key, EMPTY_DAY_NUDGE_KEY));
  const parsed = emptyDayNudgeSchema.safeParse(row?.value);
  return parsed.success ? parsed.data : EMPTY_DAY_NUDGE_DEFAULT;
}

export async function writeEmptyDayNudge(db: Database, value: EmptyDayNudge, adminId: string): Promise<void> {
  const now = new Date();
  await db
    .insert(appConfig)
    .values({ key: EMPTY_DAY_NUDGE_KEY, value, updatedBy: adminId, updatedAt: now })
    .onConflictDoUpdate({ target: appConfig.key, set: { value, updatedBy: adminId, updatedAt: now } });
}
