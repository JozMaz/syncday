import {
  ACTIVITY_PRESETS,
  addDays,
  HABIT_PRESETS,
  minuteOfDayIn,
  startOfIsoWeek,
  todayIn,
  weekdayMask,
  type LocalDate,
} from '@scheduler/core';
import {
  activeActivitiesQuery,
  activeGroupsQuery,
  activeRulesQuery,
  activeHabitsQuery,
  addChecklistItem,
  createActivity,
  createHabit,
  createRule,
  deleteHabit,
  deleteRule,
  ensureActivityInGroup,
  FALLBACK_SETTINGS,
  logHabit,
  markOccurrence,
  settingsQuery,
  toRule,
  toSettings,
} from '@/db';
import { createGroup, deleteGroup } from '@/sync';
import { kv } from '@/storage/kv';
import { chance, daysBetween, minutesOf, occursOn } from './sampleDays';
import { SAMPLE_GROUP_EVENTS, SAMPLE_GROUPS } from './sampleGroups';
import { isSampleRule, SAMPLE_GROUP_NAMES } from './sampleMatch';
import { SAMPLE_HABITS, SAMPLE_WEEK, type SampleEvent, type SampleGroupKey } from './sampleWeek';

const SEEDED_KEY = 'dev.sampleData';
/** Two weeks of history behind this one, so Insights and streaks have something to show. */
const HISTORY_DAYS = 14;

/** Habits cannot be told apart from ones the person added, so the seed remembers its own. */
interface Seeded {
  habits: string[];
}

export function hasSampleData(): boolean {
  return kv.get(SEEDED_KEY) !== null;
}

async function activityIds(): Promise<Map<string, string>> {
  const byName = new Map((await activeActivitiesQuery).map((row) => [row.name, row.id]));
  for (const preset of ACTIVITY_PRESETS) {
    if (byName.has(preset.name)) continue;
    const created = await createActivity({ ...preset, groupId: null });
    if (created) byName.set(preset.name, created.id);
  }
  return byName;
}

async function seedGroups(): Promise<Map<SampleGroupKey, string>> {
  const ids = new Map<SampleGroupKey, string>();
  for (const [key, name] of Object.entries(SAMPLE_GROUPS) as [SampleGroupKey, string][]) {
    ids.set(key, (await createGroup(name)).id);
  }
  return ids;
}

async function seedEvent(
  event: SampleEvent,
  activityId: string,
  groupId: string | null,
  monday: LocalDate,
  today: LocalDate,
) {
  const first = addDays(monday, -HISTORY_DAYS);
  const rule = await createRule({
    activityId,
    title: event.title ?? null,
    notes: null,
    startMinute: minutesOf(event.start),
    durationMin: event.minutes,
    freq: event.freq,
    detailScope: 'series',
    interval: 1,
    byWeekday: event.freq === 'weekly' ? weekdayMask(...(event.weekdays ?? [])) : null,
    byMonthDay: null,
    startDate: event.freq === 'none' ? addDays(monday, event.dayOffset ?? 0) : first,
    untilDate: null,
    priority: event.priority ?? 'none',
    assigneeId: null,
    groupId,
  });
  if (!rule) return null;

  for (const text of event.checklist ?? []) await addChecklistItem(rule.id, null, text, []);

  for (const day of daysBetween(first, today)) {
    if (!occursOn(event, day, monday)) continue;
    const key = `${event.activity}${event.title ?? ''}${day}`;
    if (chance(key, 0.8)) await markOccurrence(rule.id, day, 'done');
    else if (chance(`${key}skip`, 0.5)) await markOccurrence(rule.id, day, 'skipped');
  }
  return rule.id;
}

async function seedHabits(today: LocalDate, timeZone: string): Promise<string[]> {
  const existing = new Map((await activeHabitsQuery).map((row) => [row.name, row]));
  const created: string[] = [];

  for (const [order, sample] of SAMPLE_HABITS.entries()) {
    const preset = HABIT_PRESETS.find((habit) => habit.name === sample.name);
    if (!preset) continue;
    let habit = existing.get(sample.name);
    if (!habit) {
      habit = await createHabit(preset, { groupId: null, assigneeId: null }, order);
      if (!habit) continue;
      created.push(habit.id);
    }

    for (const day of daysBetween(addDays(today, -HISTORY_DAYS), today)) {
      const amount = chance(`${sample.name}${day}`, sample.hitRate) ? preset.target : preset.step;
      await logHabit(habit, day, 12 * 60, amount);
    }
    await logHabit(habit, today, minuteOfDayIn(timeZone), preset.step * 2);
  }
  return created;
}

/**
 * Fills a fresh account with a believable fortnight: a recurring week with
 * most past occurrences ticked off, a few skipped, one-offs with checklists,
 * three groups with their own shared plans, and habits with streaks. Remembers what it made so it can be taken back.
 */
export async function seedSampleData(): Promise<void> {
  const [settingsRow] = await settingsQuery.limit(1);
  const { timeZone } = settingsRow ? toSettings(settingsRow) : FALLBACK_SETTINGS;
  const today = todayIn(timeZone);
  const monday = startOfIsoWeek(today);
  const activities = await activityIds();

  const groups = await seedGroups();

  for (const event of [...SAMPLE_WEEK, ...SAMPLE_GROUP_EVENTS]) {
    const personal = activities.get(event.activity);
    if (!personal) continue;
    const groupId = event.group ? (groups.get(event.group) ?? null) : null;
    const activityId = await ensureActivityInGroup(personal, groupId);
    await seedEvent(event, activityId, groupId, monday, today);
  }

  const habits = await seedHabits(today, timeZone);
  kv.set(SEEDED_KEY, JSON.stringify({ habits } satisfies Seeded));
}

/**
 * Takes the sample data back out: the sample groups by name with everything in
 * them, personal events that match the sample week exactly, and the habits the
 * seed created. Finding them rather than trusting a saved list also clears
 * copies left by an earlier run.
 */
export async function removeSampleData(): Promise<void> {
  const groups = (await activeGroupsQuery).filter((row) => SAMPLE_GROUP_NAMES.has(row.name));
  const groupIds = new Set(groups.map((row) => row.id));
  const activityNames = new Map((await activeActivitiesQuery).map((row) => [row.id, row.name]));

  for (const rule of (await activeRulesQuery).map(toRule)) {
    const sample = rule.groupId
      ? groupIds.has(rule.groupId)
      : isSampleRule(rule, activityNames.get(rule.activityId));
    if (sample) await deleteRule(rule.id);
  }

  const raw = kv.get(SEEDED_KEY);
  const seeded = raw ? (JSON.parse(raw) as Seeded) : null;
  for (const id of seeded?.habits ?? []) await deleteHabit(id);
  for (const group of groups) await deleteGroup(group.id).catch(() => undefined);
  kv.remove(SEEDED_KEY);
}
