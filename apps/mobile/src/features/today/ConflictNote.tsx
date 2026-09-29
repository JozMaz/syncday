import type { DaySegment } from '@scheduler/core';
import { useTheme } from '@/theme';
import { Icon, Row, Text } from '@/ui';
import { useConflictText } from './useConflictText';

export function ConflictNote({ conflicts }: { conflicts: readonly DaySegment[] | undefined }) {
  const theme = useTheme();
  const text = useConflictText(conflicts);
  if (!text) return null;

  return (
    <Row gap="xs" align="center" style={{ flexShrink: 1 }}>
      <Icon name="exclamationmark.triangle.fill" size={11} tint={theme.color.danger} effect="bounce" />
      <Text variant="caption" tint={theme.color.danger} numberOfLines={1} style={{ flexShrink: 1 }}>
        {text}
      </Text>
    </Row>
  );
}
