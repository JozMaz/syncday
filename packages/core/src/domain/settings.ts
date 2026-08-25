import type { ColorKey, ThemeMode } from './common';
import type { Weekday } from '../time';
import type { ReminderAnchor } from './reminder';

export interface DefaultReminder {
  anchor: ReminderAnchor;
  offsetMin: number;
}

export interface QuietHours {
  enabled: boolean;
  fromMinute: number;
  toMinute: number;
}

export interface UserSettings {
  themeMode: ThemeMode;
  accentLight: ColorKey;
  accentDark: ColorKey;
  weekStart: Weekday;
  defaultReminders: DefaultReminder[];
  quietHours: QuietHours;
  timeZone: string;
}

export const DEFAULT_SETTINGS: Omit<UserSettings, 'timeZone'> = {
  themeMode: 'system',
  accentLight: 'blue',
  accentDark: 'indigo',
  weekStart: 1,
  defaultReminders: [{ anchor: 'start', offsetMin: -5 }],
  quietHours: { enabled: false, fromMinute: 1320, toMinute: 480 },
};
