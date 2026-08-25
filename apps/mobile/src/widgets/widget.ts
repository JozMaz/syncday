import { createWidget } from 'expo-widgets';
import { CurrentActivity } from './CurrentActivityWidget';
import type { CurrentActivityProps } from './types';

export const CURRENT_ACTIVITY_WIDGET = 'CurrentActivity';

export const currentActivityWidget = createWidget<CurrentActivityProps>(
  CURRENT_ACTIVITY_WIDGET,
  CurrentActivity,
);
