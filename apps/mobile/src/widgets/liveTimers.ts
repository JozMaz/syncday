import { createLiveActivity, type LiveActivity } from 'expo-widgets';
import { Platform } from 'react-native';
import { TimerActivity } from './TimerActivityLayout';
import type { TimerActivityProps } from './timerActivityTypes';

export const TIMER_ACTIVITY = 'TimerActivity';

const factory = Platform.OS === 'ios' ? createLiveActivity(TIMER_ACTIVITY, TimerActivity) : null;

export type TimerSlot = 'focus' | 'event';

/** The live activity started for each slot during this run of the app. */
const ids: Partial<Record<TimerSlot, string>> = {};

function find(slot: TimerSlot): LiveActivity<TimerActivityProps> | undefined {
  const id = ids[slot];
  return factory?.getInstances().find((instance) => instance.getId() === id);
}

/**
 * Starts, updates or ends the activity for a slot. Only works in the
 * foreground: ActivityKit refuses to start one from the background.
 */
export async function showTimer(slot: TimerSlot, props: TimerActivityProps | null) {
  if (!factory) return;
  try {
    const existing = find(slot);
    const stale = props ? new Date(props.endsAt) : undefined;

    if (!props) {
      await existing?.end('immediate');
      delete ids[slot];
      return;
    }
    if (existing) {
      await existing.update(props, stale);
      return;
    }
    ids[slot] = factory.start(props, undefined, stale).getId();
  } catch {
    // Live Activities switched off in Settings, or an older iOS: the app works without them.
  }
}

export function hasTimer(slot: TimerSlot): boolean {
  return Boolean(find(slot));
}
