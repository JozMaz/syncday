import type { QuietHours } from '../domain';
import { inQuietHours, type PlannedNotification } from '../notifications';
import { addDays, toInstant, todayIn, type LocalDate } from '../time';
import type { Habit, HabitLog } from './habit';
import { formatAmount } from './format';
import { dailyTotals, isGoalMet, lastLogMinute } from './progress';
import { isHabitDue } from './schedule';

export interface HabitReminderInput {
  habits: readonly Habit[];
  logs: readonly HabitLog[];
  now: Date;
  timeZone: string;
  quietHours: QuietHours;
  /** How far ahead to plan; the background refresh rolls it forward. */
  horizonHours?: number;
}

const DEFAULT_HORIZON_HOURS = 36;

/** Which action buttons a reminder carries; the app registers one per id. */
export function habitCategoryId(habit: Pick<Habit, 'kind' | 'step' | 'unit'>): string {
  return habit.kind === 'check' ? 'habit.check' : `habit.log.${habit.step}.${habit.unit}`;
}

function reminderText(habit: Habit, total: number | null) {
  if (habit.kind === 'check') {
    return { title: habit.name, body: 'Not done yet today.' };
  }
  const title = habit.kind === 'water' ? 'Time for some water' : habit.name;
  const goal = formatAmount(habit.target, habit.unit);
  const body =
    total === null
      ? `Today's goal: ${goal}.`
      : `${formatAmount(total, habit.unit)} of ${goal} so far.`;
  return { title, body };
}

/**
 * Today's reminders pace off the last log, so a glass drunk at 10:15 pushes
 * the next nudge out instead of it firing on a fixed grid. Once the goal is
 * met, the rest of today goes quiet.
 */
function minutesFor(habit: Habit, every: number, lastLogged: number | null): number[] {
  const start = lastLogged === null ? habit.windowFrom : lastLogged + every;
  const out: number[] = [];
  for (let minute = start; minute <= habit.windowTo; minute += every) out.push(minute);
  return out;
}

export function planHabitReminders(input: HabitReminderInput): PlannedNotification[] {
  const { habits, logs, now, timeZone, quietHours } = input;
  const horizonEnd = now.getTime() + (input.horizonHours ?? DEFAULT_HORIZON_HOURS) * 3_600_000;
  const today = todayIn(timeZone, now);
  const days = Math.ceil((input.horizonHours ?? DEFAULT_HORIZON_HOURS) / 24) + 1;
  const planned: PlannedNotification[] = [];

  for (const habit of habits) {
    const every = habit.remindEveryMin;
    if (habit.deletedAt || habit.isArchived || !every || every <= 0) continue;

    const totals = dailyTotals(logs, habit.id);

    for (let offset = 0; offset < days; offset += 1) {
      const date: LocalDate = addDays(today, offset);
      if (!isHabitDue(habit, date)) continue;
      const isToday = offset === 0;
      const total = totals.get(date) ?? 0;
      if (isToday && isGoalMet(habit, total)) continue;

      const lastLogged = isToday ? lastLogMinute(logs, habit.id, date) : null;
      const text = reminderText(habit, isToday ? total : null);

      for (const minute of minutesFor(habit, every, lastLogged)) {
        if (inQuietHours(minute, quietHours)) continue;
        const fireAt = toInstant(date, minute, timeZone);
        const at = fireAt.getTime();
        if (at <= now.getTime() || at > horizonEnd) continue;

        planned.push({
          id: `habit:${habit.id}:${date}:${minute}`,
          kind: 'habit',
          fireAt,
          ...text,
          categoryId: habitCategoryId(habit),
          data: { habitId: habit.id, amount: String(habit.step) },
        });
      }
    }
  }

  return planned.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
}

