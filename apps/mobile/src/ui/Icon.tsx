import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useRef } from 'react';
import { Platform, Text } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { SYMBOL_EFFECT, type SymbolEffect } from './symbolEffects';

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

export function Icon({ name, size = 20, tint, weight = 'semibold', effect, trigger }: IconProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const firstTrigger = useRef(trigger);
  const color = tint ?? theme.color.text;

  if (Platform.OS !== 'ios') {
    return <Text style={{ fontSize: size, color }}>◆</Text>;
  }

  const waitingForTrigger = trigger !== undefined && trigger === firstTrigger.current;
  const animate = effect && !reduceMotion && !waitingForTrigger;

  return (
    <SymbolView
      key={trigger === undefined ? undefined : String(trigger)}
      name={name as SymbolViewProps['name']}
      size={size}
      tintColor={color}
      weight={weight}
      resizeMode="scaleAspectFit"
      animationSpec={animate ? SYMBOL_EFFECT[effect] : undefined}
    />
  );
}
