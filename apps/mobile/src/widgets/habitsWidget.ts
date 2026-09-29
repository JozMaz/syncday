import {
  addDays,
  currentStreak,
  dailyTotals,
  formatAmount,
  isFeatureAllowed,
  isMyHabit,
  logsBy,
  progressOf,
  todayIn,
  toInstant,
  type Habit,
  type HabitLog,
  type LocalDate,
} from '@scheduler/core';
import { createWidget } from 'expo-widgets';
import { activeHabitsQuery, habitLogsSinceQuery, settingsQuery, toHabit, toHabitLog, toSettings, FALLBACK_SETTINGS } from '@/db';
import { currentPlan } from '@/entitlements/currentPlan';
import { readAccount } from '@/sync/session';
import { rampFor } from '@/theme';
import type { HabitWidgetItem, HabitsWidgetProps } from './habitsTypes';
import { HabitsWidget } from './HabitsWidgetLayout';
import type { SymbolName } from './types';

export const HABITS_WIDGET = 'Habits';

export const habitsWidget = createWidget<HabitsWidgetProps>(HABITS_WIDGET, HabitsWidget);

function itemsFor(habits: Habit[], logs: HabitLog[], date: LocalDate, fresh: boolean): HabitWidgetItem[] {
  return habits
    .filter((habit) => !habit.isArchived)
    .map((habit) => {
      const totals = dailyTotals(logs, habit.id);
      const total = fresh ? 0 : (totals.get(date) ?? 0);
      return {
        name: habit.name,
        symbol: habit.symbol as SymbolName,
        tone: { light: rampFor(habit.color, 'light').base, dark: rampFor(habit.color, 'dark').base },
        progress: progressOf(habit, total),
        amount: `${formatAmount(total, habit.unit)} of ${formatAmount(habit.target, habit.unit)}`,
        streak: currentStreak(habit, totals, date),
      };
    });
}

/** Today's totals now, and an empty day from midnight so the widget resets on its own. */
export async function refreshHabitsWidget() {
  try {
    const [settingsRow] = await settingsQuery.limit(1);
    const settings = settingsRow ? toSettings(settingsRow) : FALLBACK_SETTINGS;
    const today = todayIn(settings.timeZone);
    const tomorrow = addDays(today, 1);
    const locked = !isFeatureAllowed(currentPlan(), 'extraWidgets');
    const viewerId = (await readAccount())?.id ?? null;
    const habits = (await activeHabitsQuery).map(toHabit).filter((habit) => isMyHabit(habit, viewerId));
    const logs = logsBy((await habitLogsSinceQuery(addDays(today, -60))).map(toHabitLog), viewerId);

    const base = { locked, message: locked ? 'Track water and habits with Pro' : 'Add a habit in the app' };
    habitsWidget.updateTimeline([
      { date: new Date(), props: { ...base, habits: itemsFor(habits, logs, today, false) } },
      {
        date: toInstant(tomorrow, 0, settings.timeZone),
        props: { ...base, habits: itemsFor(habits, logs, tomorrow, true) },
      },
    ]);
  } catch {
    // A widget that cannot refresh must never take the app down.
  }
}
