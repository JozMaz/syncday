import {
  advanceFocus,
  isFocusFinished,
  pauseFocus,
  resumeFocus,
  skipFocus,
  startFocus,
  type FocusConfig,
} from '@scheduler/core';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { mirrorFocus, recordFocus } from './focusEffects';
import { readFocus, subscribeFocus, writeFocus, type FocusSession } from './focusStore';

export type FocusMeta = Omit<FocusSession, 'state'>;

function commit(session: FocusSession | null) {
  writeFocus(session);
  void mirrorFocus(session);
}

async function finish(session: FocusSession) {
  await recordFocus(session, Date.now());
  commit(null);
}

/** Catches up on steps that ran out while the app was away, and ends a finished session. */
function catchUp() {
  const session = readFocus();
  if (!session) return;
  const now = Date.now();
  const state = advanceFocus(session.state, now);
  if (isFocusFinished(state, now)) void finish({ ...session, state });
  else if (state !== session.state) commit({ ...session, state });
}

export function useFocusSession() {
  const session = useSyncExternalStore(subscribeFocus, readFocus);

  useEffect(() => {
    catchUp();
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') catchUp();
    });
    return () => subscription.remove();
  }, []);

  const update = useCallback((change: (s: FocusSession) => FocusSession['state']) => {
    const current = readFocus();
    if (current) commit({ ...current, state: change(current) });
  }, []);

  return {
    session,
    catchUp,
    start: (meta: FocusMeta, config: FocusConfig) =>
      commit({ ...meta, state: startFocus(config, Date.now()) }),
    pause: () => update((s) => pauseFocus(s.state, Date.now())),
    resume: () => update((s) => resumeFocus(s.state, Date.now())),
    skip: () => update((s) => skipFocus(s.state, Date.now())),
    stop: () => {
      const current = readFocus();
      if (current) void finish(current);
    },
  };
}
