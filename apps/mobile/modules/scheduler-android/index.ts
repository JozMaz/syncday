import { requireOptionalNativeModule } from 'expo';

export interface SchedulerAndroidModule {
  /** Stores a widget's timeline (`[{ date, props }]` as JSON) and redraws it. */
  setWidgetTimeline(kind: string, timelineJson: string): void;
  /** Shows, updates or, with `null`, removes the ongoing countdown for a slot. */
  showOngoingTimer(slot: string, propsJson: string | null): void;
  canScheduleExactAlarms(): boolean;
  openExactAlarmSettings(): void;
}

/** Null on iOS and in Expo Go, where the module is not linked. */
export const SchedulerAndroid = requireOptionalNativeModule<SchedulerAndroidModule>('SchedulerAndroid');
