import { View } from 'react-native';
import { useTheme } from '@/theme';

export interface ProgressBarProps {
  value: number;
  tint?: string;
  track?: string;
  height?: number;
}

export function ProgressBar({ value, tint, track, height = 6 }: ProgressBarProps) {
  const theme = useTheme();
  const clamped = Math.min(1, Math.max(0, value));

  return (
    <View
      style={{
        height,
        borderRadius: height / 2,
        backgroundColor: track ?? theme.color.surfaceSunken,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          width: `${clamped * 100}%`,
          height: '100%',
          borderRadius: height / 2,
          backgroundColor: tint ?? theme.color.accent,
        }}
      />
    </View>
  );
}
