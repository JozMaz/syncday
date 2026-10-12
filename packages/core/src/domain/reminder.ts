import type { Id, SyncMeta } from './common';

export const REMINDER_ANCHORS = ['start', 'end'] as const;

export type ReminderAnchor = (typeof REMINDER_ANCHORS)[number];

export interface Reminder extends SyncMeta {
  id: Id;
  ruleId: Id;
  anchor: ReminderAnchor;
  offsetMin: number;
  enabled: boolean;
}

export const REMINDER_OFFSET_PRESETS: readonly number[] = [0, -5, -10, -15, -30, -60];
