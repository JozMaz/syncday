import type { SymbolViewProps } from 'expo-symbols';
import type { SymbolEffect } from './symbolEffects';

export interface IconProps {
  name: string;
  size?: number;
  tint?: string;
  weight?: SymbolViewProps['weight'];
  effect?: SymbolEffect;
  /**
   * Replays `effect` each time it changes, e.g. a tap count or a done flag.
   * Without it the effect plays on mount, or loops if it repeats.
   */
  trigger?: string | number | boolean;
}
