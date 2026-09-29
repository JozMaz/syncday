import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export interface FrostedProps {
  /** `backdrop` sits behind a lifted element; `menu` is the panel of choices beside it. */
  tone: 'backdrop' | 'menu';
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}
