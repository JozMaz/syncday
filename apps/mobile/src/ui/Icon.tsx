import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useRef } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import { useTheme } from '@/theme';
import type { IconProps } from './Icon.types';
import { SYMBOL_EFFECT } from './symbolEffects';

export type { IconProps };

export function Icon({ name, size = 20, tint, weight = 'semibold', effect, trigger }: IconProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const firstTrigger = useRef(trigger);

  const waitingForTrigger = trigger !== undefined && trigger === firstTrigger.current;
  const animate = effect && !reduceMotion && !waitingForTrigger;

  return (
    <SymbolView
      key={trigger === undefined ? undefined : String(trigger)}
      name={name as SymbolViewProps['name']}
      size={size}
      tintColor={tint ?? theme.color.text}
      weight={weight}
      resizeMode="scaleAspectFit"
      animationSpec={animate ? SYMBOL_EFFECT[effect] : undefined}
    />
  );
}
