export type FocusPhase = 'focus' | 'break' | 'longBreak';

export interface FocusConfig {
  focusMin: number;
  breakMin: number;
  longBreakMin: number;
  rounds: number;
}

export const DEFAULT_FOCUS: FocusConfig = { focusMin: 25, breakMin: 5, longBreakMin: 15, rounds: 4 };

export interface FocusStep {
  phase: FocusPhase;
  minutes: number;
  /** 1-based focus round this step belongs to. */
  round: number;
}

/** One unbroken stretch of focus: no breaks, no rounds. */
export function continuousFocus(minutes: number): FocusConfig {
  return { focusMin: Math.max(1, Math.round(minutes)), breakMin: 0, longBreakMin: 0, rounds: 1 };
}

export function isContinuous(config: FocusConfig): boolean {
  return config.rounds === 1 && config.breakMin === 0 && config.longBreakMin === 0;
}

/** Focus, break, focus, … and a long break to finish; a break of no length is left out. */
export function focusSteps(config: FocusConfig): FocusStep[] {
  const steps: FocusStep[] = [];
  for (let round = 1; round <= config.rounds; round += 1) {
    steps.push({ phase: 'focus', minutes: config.focusMin, round });
    const last = round === config.rounds;
    const minutes = last ? config.longBreakMin : config.breakMin;
    if (minutes > 0) steps.push({ phase: last ? 'longBreak' : 'break', minutes, round });
  }
  return steps;
}

/** Times are epoch milliseconds so the state survives JSON and a Live Activity. */
export interface FocusState {
  config: FocusConfig;
  step: number;
  stepStartedAt: number;
  stepEndsAt: number;
  /** Set while paused: what was left of the step when it stopped. */
  pausedRemainingMs: number | null;
  startedAt: number;
}

const MS = 60_000;

export function startFocus(config: FocusConfig, now: number): FocusState {
  const first = focusSteps(config)[0]!;
  return {
    config,
    step: 0,
    stepStartedAt: now,
    stepEndsAt: now + first.minutes * MS,
    pausedRemainingMs: null,
    startedAt: now,
  };
}

/** Rolls through every step whose time has run out while nobody was looking. */
export function advanceFocus(state: FocusState, now: number): FocusState {
  if (state.pausedRemainingMs !== null) return state;
  const steps = focusSteps(state.config);
  let next = state;
  while (now >= next.stepEndsAt && next.step < steps.length - 1) {
    const step = next.step + 1;
    next = {
      ...next,
      step,
      stepStartedAt: next.stepEndsAt,
      stepEndsAt: next.stepEndsAt + steps[step]!.minutes * MS,
    };
  }
  return next;
}

export function pauseFocus(state: FocusState, now: number): FocusState {
  if (state.pausedRemainingMs !== null) return state;
  return { ...state, pausedRemainingMs: Math.max(0, state.stepEndsAt - now) };
}

export function resumeFocus(state: FocusState, now: number): FocusState {
  if (state.pausedRemainingMs === null) return state;
  const steps = focusSteps(state.config);
  const length = steps[state.step]!.minutes * MS;
  const endsAt = now + state.pausedRemainingMs;
  return { ...state, stepStartedAt: endsAt - length, stepEndsAt: endsAt, pausedRemainingMs: null };
}

/** Jumps to the start of the next step, or finishes on the last one. */
export function skipFocus(state: FocusState, now: number): FocusState {
  const steps = focusSteps(state.config);
  if (state.step >= steps.length - 1) return { ...state, stepEndsAt: now, pausedRemainingMs: null };
  const step = state.step + 1;
  return {
    ...state,
    step,
    stepStartedAt: now,
    stepEndsAt: now + steps[step]!.minutes * MS,
    pausedRemainingMs: null,
  };
}

export function isFocusFinished(state: FocusState, now: number): boolean {
  const steps = focusSteps(state.config);
  return state.step === steps.length - 1 && state.pausedRemainingMs === null && now >= state.stepEndsAt;
}

export function currentStep(state: FocusState): FocusStep {
  return focusSteps(state.config)[state.step]!;
}

export function remainingMs(state: FocusState, now: number): number {
  return state.pausedRemainingMs ?? Math.max(0, state.stepEndsAt - now);
}

/** Minutes actually spent in focus steps, for the record once a session ends. */
export function focusedMinutes(state: FocusState, now: number): number {
  const steps = focusSteps(state.config);
  let total = 0;
  for (let i = 0; i < state.step; i += 1) if (steps[i]!.phase === 'focus') total += steps[i]!.minutes;
  if (steps[state.step]!.phase === 'focus') {
    const elapsed = steps[state.step]!.minutes * MS - remainingMs(state, now);
    total += Math.floor(elapsed / MS);
  }
  return total;
}

export function formatClock(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
