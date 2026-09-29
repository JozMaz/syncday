import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FOCUS,
  advanceFocus,
  currentStep,
  focusSteps,
  focusedMinutes,
  formatClock,
  isFocusFinished,
  pauseFocus,
  remainingMs,
  resumeFocus,
  skipFocus,
  startFocus,
} from './pomodoro';

const MIN = 60_000;
const config = { focusMin: 25, breakMin: 5, longBreakMin: 15, rounds: 2 };

describe('pomodoro', () => {
  it('lays out focus and breaks with a long break to finish', () => {
    expect(focusSteps(config).map((s) => `${s.phase}:${s.minutes}`)).toEqual([
      'focus:25',
      'break:5',
      'focus:25',
      'longBreak:15',
    ]);
    expect(focusSteps(DEFAULT_FOCUS)).toHaveLength(8);
  });

  it('moves on by itself when a step runs out', () => {
    const state = advanceFocus(startFocus(config, 0), 27 * MIN);
    expect(currentStep(state).phase).toBe('break');
    expect(remainingMs(state, 27 * MIN)).toBe(3 * MIN);
  });

  it('holds the clock while paused', () => {
    const paused = pauseFocus(startFocus(config, 0), 10 * MIN);
    expect(advanceFocus(paused, 60 * MIN).step).toBe(0);
    const resumed = resumeFocus(paused, 60 * MIN);
    expect(remainingMs(resumed, 60 * MIN)).toBe(15 * MIN);
  });

  it('skips to the next step from now', () => {
    const skipped = skipFocus(startFocus(config, 0), 5 * MIN);
    expect(currentStep(skipped).phase).toBe('break');
    expect(skipped.stepEndsAt).toBe(10 * MIN);
  });

  it('finishes after the last step', () => {
    const end = (25 + 5 + 25 + 15) * MIN;
    const state = advanceFocus(startFocus(config, 0), end);
    expect(isFocusFinished(state, end)).toBe(true);
    expect(focusedMinutes(state, end)).toBe(50);
  });

  it('counts part of a focus step that was stopped early', () => {
    expect(focusedMinutes(startFocus(config, 0), 12.5 * MIN)).toBe(12);
  });

  it('formats a countdown', () => {
    expect(formatClock(25 * MIN)).toBe('25:00');
    expect(formatClock(61_500)).toBe('1:02');
  });
});

describe('planFocusNotifications', () => {
  it('announces the next two step changes', async () => {
    const { planFocusNotifications } = await import('./notify');
    const plan = planFocusNotifications(startFocus(config, 0), 0);
    expect(plan.map((n) => [n.title, n.fireAt.getTime() / MIN])).toEqual([
      ['Focus done', 25],
      ['Break over', 30],
    ]);
  });

  it('stays silent while paused', async () => {
    const { planFocusNotifications } = await import('./notify');
    expect(planFocusNotifications(pauseFocus(startFocus(config, 0), 1), 1)).toEqual([]);
  });
});
