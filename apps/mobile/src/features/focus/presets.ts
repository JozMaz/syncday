import type { FocusConfig } from '@scheduler/core';

export const FOCUS_PRESETS: readonly { id: string; label: string; config: FocusConfig }[] = [
  { id: 'classic', label: '25 / 5', config: { focusMin: 25, breakMin: 5, longBreakMin: 15, rounds: 4 } },
  { id: 'deep', label: '50 / 10', config: { focusMin: 50, breakMin: 10, longBreakMin: 20, rounds: 3 } },
  { id: 'sprint', label: '15 / 3', config: { focusMin: 15, breakMin: 3, longBreakMin: 10, rounds: 4 } },
];
