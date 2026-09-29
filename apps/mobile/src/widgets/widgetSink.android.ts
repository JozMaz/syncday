import type { WidgetTimelineEntry } from 'expo-widgets';
import { SchedulerAndroid } from '@/native/schedulerAndroid';
import type { HabitsWidgetProps } from './habitsTypes';
import type { CurrentActivityProps } from './types';

/** The Glance widgets read the same timeline the iOS ones do, keyed by epoch milliseconds. */
function push<T extends object>(kind: string, entries: WidgetTimelineEntry<T>[]) {
  const timeline = entries.map((entry) => ({ date: entry.date.getTime(), props: entry.props }));
  SchedulerAndroid?.setWidgetTimeline(kind, JSON.stringify(timeline));
}

export function pushCurrentActivity(entries: WidgetTimelineEntry<CurrentActivityProps>[]) {
  push('CurrentActivity', entries);
}

export function pushHabits(entries: WidgetTimelineEntry<HabitsWidgetProps>[]) {
  push('Habits', entries);
}
