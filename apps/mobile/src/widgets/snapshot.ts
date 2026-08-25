import {
  addDays,
  buildNowSnapshot,
  expandRules,
  formatDuration,
  formatRange,
  minuteOfDayIn,
  segmentsForDay,
  todayIn,
  type Activity,
  type DaySegment,
  type Id,
  type Moment,
} from '@scheduler/core';
import {
  activeActivitiesQuery,
  activeOverridesQuery,
  activeRulesQuery,
  settingsQuery,
  toActivity,
  toOverride,
  toRule,
  toSettings,
  FALLBACK_SETTINGS,
} from '@/db';
import { rampFor } from '@/theme';
import type { CurrentActivityProps, SymbolName, WidgetEntryItem, WidgetTone } from './types';

export interface DayContext {
  segments: DaySegment[];
  activities: Map<Id, Activity>;
  timeZone: string;
  moment: Moment;
}

function toneFor(activity: Activity | undefined): WidgetTone {
  const color = activity?.color ?? 'graphite';
  return { light: rampFor(color, 'light').base, dark: rampFor(color, 'dark').base };
}

function toItem(
  segment: DaySegment,
  activities: Map<Id, Activity>,
  untilMin: number | null,
): WidgetEntryItem {
  const activity = activities.get(segment.activityId);
  return {
    title: segment.title ?? activity?.name ?? 'Untitled',
    symbol: (activity?.symbol ?? 'circle.fill') as SymbolName,
    range: formatRange(segment.startMinute, segment.endMinute),
    startsIn: untilMin === null ? null : formatDuration(untilMin),
    tone: toneFor(activity),
  };
}

/** Loads everything the widget needs for a 24-hour window in one pass. */
export async function loadDayContext(now: Date = new Date()): Promise<DayContext> {
  const [rules, overrides, activityRows, settingsRows] = await Promise.all([
    activeRulesQuery,
    activeOverridesQuery,
    activeActivitiesQuery,
    settingsQuery.limit(1),
  ]);

  const settings = settingsRows[0] ? toSettings(settingsRows[0]) : FALLBACK_SETTINGS;
  const date = todayIn(settings.timeZone, now);
  const occurrences = expandRules(rules.map(toRule), overrides.map(toOverride), {
    from: date,
    to: addDays(date, 1),
  });

  return {
    segments: [
      ...segmentsForDay(occurrences, date),
      ...segmentsForDay(occurrences, addDays(date, 1)),
    ],
    activities: new Map(
      activityRows.map((row) => {
        const activity = toActivity(row);
        return [activity.id, activity];
      }),
    ),
    timeZone: settings.timeZone,
    moment: { date, minute: minuteOfDayIn(settings.timeZone, now) },
  };
}

export function propsAtMoment(context: DayContext, moment: Moment): CurrentActivityProps {
  const snapshot = buildNowSnapshot(context.segments, moment);
  const upcoming = context.segments
    .filter((segment) => segment.startMinute > moment.minute && segment.date === moment.date)
    .slice(0, 4);

  return {
    current: snapshot.current
      ? {
          ...toItem(snapshot.current, context.activities, null),
          progress: snapshot.progress,
          remaining: formatDuration(snapshot.remainingMin),
        }
      : null,
    next: snapshot.next
      ? toItem(snapshot.next, context.activities, snapshot.untilNextMin)
      : null,
    rest: upcoming.map((segment) => toItem(segment, context.activities, null)),
    emptyLabel: 'Nothing scheduled',
  };
}
