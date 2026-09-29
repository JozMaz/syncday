import { SchedulerAndroid } from '@/native/schedulerAndroid';
import type { TimerActivityProps, TimerSlot } from './timerActivityTypes';

export type { TimerSlot };

const shown = new Set<TimerSlot>();

/** An ongoing notification counting down, standing in for the iOS Live Activity. */
export async function showTimer(slot: TimerSlot, props: TimerActivityProps | null) {
  SchedulerAndroid?.showOngoingTimer(slot, props ? JSON.stringify(props) : null);
  if (props) shown.add(slot);
  else shown.delete(slot);
}

export function hasTimer(slot: TimerSlot): boolean {
  return shown.has(slot);
}
