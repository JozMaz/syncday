import type { AnimationSpec } from 'expo-symbols';

export const SYMBOL_EFFECT = {
  bounce: { effect: { type: 'bounce', direction: 'up' } },
  bounceDown: { effect: { type: 'bounce', direction: 'down' } },
  pop: { effect: { type: 'scale', direction: 'up' }, speed: 1.4 },
  pulse: { effect: { type: 'pulse', wholeSymbol: true }, repeating: true },
  wave: { variableAnimationSpec: { iterative: true, reversing: true } },
} as const satisfies Record<string, AnimationSpec>;

export type SymbolEffect = keyof typeof SYMBOL_EFFECT;
