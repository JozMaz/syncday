import { createWidget } from 'expo-widgets';
import { CurrentActivity } from './CurrentActivityWidget';
import type { HabitsWidgetProps } from './habitsTypes';
import { HabitsWidget } from './HabitsWidgetLayout';
import type { CurrentActivityProps } from './types';

export const CURRENT_ACTIVITY_WIDGET = 'CurrentActivity';
export const HABITS_WIDGET = 'Habits';

export const currentActivityWidget = createWidget<CurrentActivityProps>(
  CURRENT_ACTIVITY_WIDGET,
  CurrentActivity,
);

export const habitsWidget = createWidget<HabitsWidgetProps>(HABITS_WIDGET, HabitsWidget);
