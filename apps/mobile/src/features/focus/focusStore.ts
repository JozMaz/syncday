import type { ColorKey, FocusState } from '@scheduler/core';
import { kv } from '@/storage/kv';

export interface FocusSession {
  state: FocusState;
  title: string;
  symbol: string;
  color: ColorKey;
  activityId: string | null;
  ruleId: string | null;
}

const KEY = 'focus.session';
const listeners = new Set<() => void>();
let cached: FocusSession | null | undefined;

/**
 * The running session lives on the device only: it is a stopwatch, not data.
 * What it produced is recorded as a focus session once it ends.
 */
export function readFocus(): FocusSession | null {
  if (cached !== undefined) return cached;
  const raw = kv.get(KEY);
  try {
    cached = raw ? (JSON.parse(raw) as FocusSession) : null;
  } catch {
    cached = null;
  }
  return cached;
}

export function writeFocus(session: FocusSession | null) {
  cached = session;
  if (session) kv.set(KEY, JSON.stringify(session));
  else kv.remove(KEY);
  for (const listener of listeners) listener();
}

export function subscribeFocus(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
