import type { WidgetTimelineEntry } from 'expo-widgets';
import type { HabitsWidgetProps } from './habitsTypes';
import type { CurrentActivityProps } from './types';
import { currentActivityWidget, habitsWidget } from './widget';
import { withoutNulls } from './withoutNulls';

export function pushCurrentActivity(entries: WidgetTimelineEntry<CurrentActivityProps>[]) {
  currentActivityWidget.updateTimeline(
    entries.map((entry) => ({ ...entry, props: withoutNulls(entry.props) })),
  );
}

export function pushHabits(entries: WidgetTimelineEntry<HabitsWidgetProps>[]) {
  habitsWidget.updateTimeline(
    entries.map((entry) => ({ ...entry, props: withoutNulls(entry.props) })),
  );
}
