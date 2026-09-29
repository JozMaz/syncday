import type { PlannedNotification } from '../notifications';
import { focusSteps, type FocusState } from './pomodoro';

const MS = 60_000;

function message(next: ReturnType<typeof focusSteps>[number] | undefined) {
  if (!next) return { title: 'Session complete', body: 'Nice work. Time to step away for a bit.' };
  if (next.phase === 'focus') return { title: 'Break over', body: `Round ${next.round}: back to it.` };
  const kind = next.phase === 'longBreak' ? 'long break' : 'break';
  return { title: 'Focus done', body: `Take a ${next.minutes} min ${kind}.` };
}

/** The next step changes of a running session; nothing while it is paused. */
export function planFocusNotifications(
  state: FocusState | null,
  now: number,
  limit = 2,
): PlannedNotification[] {
  if (!state || state.pausedRemainingMs !== null) return [];
  const steps = focusSteps(state.config);
  const out: PlannedNotification[] = [];

  let endsAt = state.stepEndsAt;
  for (let step = state.step; step < steps.length && out.length < limit; step += 1) {
    if (step > state.step) endsAt += steps[step]!.minutes * MS;
    if (endsAt <= now) continue;
    out.push({
      id: `focus:${state.startedAt}:${step}`,
      kind: 'focus',
      fireAt: new Date(endsAt),
      ...message(steps[step + 1]),
      data: { focus: String(state.startedAt) },
    });
  }
  return out;
}
