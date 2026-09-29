import type { WidgetTimelineEntry } from 'expo-widgets';
import type { HabitsWidgetProps } from './habitsTypes';
import type { CurrentActivityProps } from './types';
import { currentActivityWidget, habitsWidget } from './widget';

export function pushCurrentActivity(entries: WidgetTimelineEntry<CurrentActivityProps>[]) {
  currentActivityWidget.updateTimeline(entries);
}

export function pushHabits(entries: WidgetTimelineEntry<HabitsWidgetProps>[]) {
  habitsWidget.updateTimeline(entries);
}
