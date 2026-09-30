import {
  currentStep,
  focusedMinutes,
  formatClock,
  isContinuous,
  todayIn,
  deviceTimeZone,
} from '@scheduler/core';
import { recordFocusSession } from '@/db';
import { syncNotifications } from '@/notifications';
import { rampFor } from '@/theme';
import { showTimer, type TimerActivityProps } from '@/widgets';
import type { FocusSession } from './focusStore';

function stepLabel(session: FocusSession): string {
  const step = currentStep(session.state);
  if (step.phase === 'focus' && isContinuous(session.state.config)) return 'FOCUS';
  if (step.phase === 'focus') return `FOCUS · ${step.round} OF ${session.state.config.rounds}`;
  return step.phase === 'longBreak' ? 'LONG BREAK' : 'BREAK';
}

export function timerProps(session: FocusSession): TimerActivityProps {
  const { state } = session;
  return {
    title: session.title,
    label: stepLabel(session),
    symbol: (currentStep(state).phase === 'focus' ? session.symbol : 'cup.and.saucer.fill') as TimerActivityProps['symbol'],
    tone: { light: rampFor(session.color, 'light').base, dark: rampFor(session.color, 'dark').base },
    startsAt: state.stepStartedAt,
    endsAt: state.stepEndsAt,
    pausedLabel:
      state.pausedRemainingMs === null ? null : `Paused · ${formatClock(state.pausedRemainingMs)}`,
  };
}

/** Everything outside the screen that mirrors the session: Lock Screen and notifications. */
export async function mirrorFocus(session: FocusSession | null) {
  await showTimer('focus', session ? timerProps(session) : null);
  await syncNotifications();
}

export async function recordFocus(session: FocusSession, now: number) {
  await recordFocusSession({
    activityId: session.activityId,
    ruleId: session.ruleId,
    date: todayIn(deviceTimeZone(), new Date(session.state.startedAt)),
    startedAt: new Date(session.state.startedAt).toISOString(),
    minutes: focusedMinutes(session.state, now),
  });
}

