import { formatDuration, formatMinutes, mergeSpans } from '@scheduler/core';
import { useState } from 'react';
import { View } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Column, Row, Text } from '@/ui';
import type { EventOverlaps } from './useEventOverlaps';

const HEIGHT = 12;

/**
 * This event as one bar from its start to its end, red wherever something
 * else runs at the same time. The rows below say what and exactly when.
 */
export function OverlapBar({ overlaps }: { overlaps: EventOverlaps }) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const { segment, activity } = overlaps.self;
  const ramp = theme.ramp(activity?.color ?? theme.accentKey);

  const total = Math.max(1, segment.endMinute - segment.startMinute);
  const clashes = mergeSpans(overlaps.entries.map((entry) => entry.window));
  const clashing = clashes.reduce((sum, span) => sum + span.endMinute - span.startMinute, 0);
  const x = (minute: number) => ((minute - segment.startMinute) / total) * width;

  return (
    <Column gap="sm">
      {clashing >= total ? (
        <Text variant="callout" tint={theme.color.danger}>
          {t('overlap.shareWhole')}
        </Text>
      ) : (
        <Text variant="callout" color="secondary">
          <Text variant="callout" tint={theme.color.danger}>
            {formatDuration(clashing)}
          </Text>
          {t('overlap.share', { total: formatDuration(total) })}
        </Text>
      )}

      <View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{
          height: HEIGHT,
          borderRadius: HEIGHT / 2,
          overflow: 'hidden',
          backgroundColor: ramp.soft,
          borderWidth: 1,
          borderColor: ramp.border,
        }}
      >
        {width > 0
          ? clashes.map((span) => (
              <View
                key={span.startMinute}
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: x(span.startMinute),
                  width: Math.max(3, x(span.endMinute) - x(span.startMinute)),
                  backgroundColor: theme.color.danger,
                }}
              />
            ))
          : null}
      </View>

      <Row justify="space-between">
        <Text variant="mono" color="tertiary">
          {formatMinutes(segment.startMinute)}
        </Text>
        <Text variant="mono" color="tertiary">
          {formatMinutes(segment.endMinute)}
        </Text>
      </Row>
    </Column>
  );
}
