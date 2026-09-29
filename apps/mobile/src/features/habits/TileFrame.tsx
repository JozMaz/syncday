import type { ReactNode } from 'react';
import { useTheme } from '@/theme';
import { Column, Pressable } from '@/ui';

export const TILE_WIDTH = 92;
export const RING_SIZE = 62;

interface Props {
  children: ReactNode;
  onPress: () => void;
  onLongPress?: () => void;
  haptic?: 'light' | 'selection' | 'none';
}

export function TileFrame({ children, onPress, onLongPress, haptic = 'light' }: Props) {
  const theme = useTheme();

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      haptic={haptic}
      scaleOnPress
      dimOnPress={false}
      style={{ width: TILE_WIDTH }}
    >
      <Column gap="xs" align="center" style={{ paddingVertical: theme.spacing.xs }}>
        {children}
      </Column>
    </Pressable>
  );
}
