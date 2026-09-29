import type { PressableProps as RNPressableProps, StyleProp, ViewStyle } from 'react-native';

export interface PressableProps extends Omit<RNPressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  haptic?: 'light' | 'medium' | 'selection' | 'none';
  dimOnPress?: boolean;
  /** Shrinks slightly under the finger, the way a card gives when pressed. */
  scaleOnPress?: boolean;
}
