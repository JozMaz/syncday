import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme';
import type { FabProps } from './Fab.types';
import { Icon } from './Icon';

const SIZE = 56;
const MARGIN = 16;

/** The screen's primary action, floating bottom-end above the content. */
export function Fab({ sf, label, onPress }: FabProps) {
  const theme = useTheme();

  return (
    <View
      style={{
        position: 'absolute',
        right: MARGIN,
        bottom: MARGIN,
        borderRadius: SIZE / 2,
        boxShadow: '0 3px 8px rgba(0, 0, 0, 0.24)',
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        android_ripple={{ color: 'rgba(255, 255, 255, 0.24)', borderless: false, foreground: true }}
        style={{
          width: SIZE,
          height: SIZE,
          borderRadius: SIZE / 2,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.color.accent,
        }}
      >
        <Icon name={sf} size={22} tint={theme.color.onAccent} />
      </Pressable>
    </View>
  );
}
