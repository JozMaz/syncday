import { formatMinutes, spanOf } from '@scheduler/core';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme, withAlpha } from '@/theme';
import { Text } from '@/ui';
import { axisTicks } from './axisTicks';
import type { EventOverlaps } from './useEventOverlaps';

const LANE = 10;
const LANE_GAP = 8;
const MAX_LANES = 7;
const LABEL_WIDTH = 44;
const MIN_BAR = 6;

/**
 * The event and everything it clashes with on one axis, one lane each, with
 * the shared stretches washed in red across all of them.
 */
export function OverlapTimeline({ overlaps }: { overlaps: EventOverlaps }) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const lanes = [overlaps.self, ...overlaps.entries].slice(0, MAX_LANES);
  const axis = spanOf(lanes.map((lane) => lane.segment));
  if (!axis) return null;

  const total = Math.max(1, axis.endMinute - axis.startMinute);
  const x = (minute: number) => ((minute - axis.startMinute) / total) * width;
  const height = lanes.length * LANE + (lanes.length - 1) * LANE_GAP;
  const ticks = axisTicks(axis);

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <View style={{ height, marginVertical: theme.spacing.sm }}>
        {width > 0
          ? ticks.map((minute) => (
              <View
                key={minute}
                style={{
                  position: 'absolute',
                  top: -6,
                  bottom: -6,
                  left: x(minute),
                  width: StyleSheet.hairlineWidth,
                  backgroundColor: theme.color.separator,
                }}
              />
            ))
          : null}

        {width > 0
          ? overlaps.entries.map(({ segment, window }) => (
              <View
                key={segment.key}
                style={{
                  position: 'absolute',
                  top: -6,
                  bottom: -6,
                  left: x(window.startMinute),
                  width: x(window.endMinute) - x(window.startMinute),
                  borderRadius: 4,
                  backgroundColor: withAlpha(theme.color.danger, 0.12),
                  borderLeftWidth: 1.5,
                  borderRightWidth: 1.5,
                  borderColor: withAlpha(theme.color.danger, 0.5),
                }}
              />
            ))
          : null}

        {width > 0
          ? lanes.map(({ segment, activity }, index) => {
              const ramp = theme.ramp(activity?.color ?? theme.accentKey);
              return (
                <View
                  key={segment.key}
                  style={{
                    position: 'absolute',
                    top: index * (LANE + LANE_GAP),
                    left: x(segment.startMinute),
                    width: Math.max(MIN_BAR, x(segment.endMinute) - x(segment.startMinute)),
                    height: LANE,
                    borderRadius: LANE / 2,
                    backgroundColor: index === 0 ? ramp.base : withAlpha(ramp.base, 0.55),
                  }}
                />
              );
            })
          : null}
      </View>

      <View style={{ height: 16, marginTop: theme.spacing.xs }}>
        {width > 0
          ? ticks.map((minute) => (
              <Text
                key={minute}
                variant="mono"
                color="tertiary"
                style={{
                  position: 'absolute',
                  width: LABEL_WIDTH,
                  textAlign: 'center',
                  left: Math.min(Math.max(0, x(minute) - LABEL_WIDTH / 2), width - LABEL_WIDTH),
                }}
              >
                {formatMinutes(minute)}
              </Text>
            ))
          : null}
      </View>
    </View>
  );
}
