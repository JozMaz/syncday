import { useTheme } from '@/theme';
import { Icon, Row, Text } from '@/ui';

/** Shown from a two-day run; it starts to flicker once the run is worth protecting. */
export function StreakFlame({ streak }: { streak: number }) {
  const theme = useTheme();
  if (streak < 2) return null;
  const tint = theme.ramp('orange').base;

  return (
    <Row gap="xs" align="center">
      <Icon name="flame.fill" size={11} tint={tint} effect={streak >= 3 ? 'pulse' : undefined} />
      <Text variant="caption" tint={tint} style={{ fontSize: 11 }}>
        {streak}
      </Text>
    </Row>
  );
}
