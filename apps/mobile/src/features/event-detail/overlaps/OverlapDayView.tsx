import { formatMinutes } from '@scheduler/core';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';
import { Text } from '@/ui';
import { dayViewLayout } from './dayViewLayout';
import { OverlapBlock } from './OverlapBlock';
import type { EventOverlaps } from './useEventOverlaps';

const LABEL_WIDTH = 44;
const COLUMN_GAP = 4;
const TARGET_HEIGHT = 300;
const MIN_BLOCK = 22;
/** The event's own column is narrower than a clash's: its name is already the screen title. */
const SELF_WEIGHT = 0.7;

/**
 * A slice of the day, drawn like the calendar: time runs down, the event on the
 * left, whatever clashes with it side by side at the same height.
 */
export function OverlapDayView({ overlaps }: { overlaps: EventOverlaps }) {
  const theme = useTheme();
  const router = useRouter();
  const [width, setWidth] = useState(0);
  const layout = dayViewLayout(
    overlaps.self.segment,
    overlaps.entries.map((entry) => entry.segment),
  );

  const span = layout.axis.endMinute - layout.axis.startMinute;
  const pxPerMinute = Math.min(1.4, Math.max(0.45, TARGET_HEIGHT / span));
  const height = span * pxPerMinute;
  const y = (minute: number) => (minute - layout.axis.startMinute) * pxPerMinute;

  const track = Math.max(0, width - LABEL_WIDTH);
  const unit = (track - COLUMN_GAP * (layout.columns - 1)) / (SELF_WEIGHT + layout.columns - 1);
  const columnLeft = (column: number) =>
    LABEL_WIDTH + (column === 0 ? 0 : SELF_WEIGHT * unit + COLUMN_GAP + (column - 1) * (unit + COLUMN_GAP));
  const blocks = new Map(
    [overlaps.self, ...overlaps.entries].map((block) => [block.segment.key, block]),
  );

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={{ height: height + 8 }}>
      {layout.hours.map((minute) => (
        <View key={minute} style={{ position: 'absolute', top: y(minute), left: 0, right: 0 }}>
          <View
            style={{
              marginLeft: LABEL_WIDTH,
              height: StyleSheet.hairlineWidth,
              backgroundColor: theme.color.separator,
            }}
          />
          <Text variant="mono" color="tertiary" style={{ position: 'absolute', top: -8, left: 0 }}>
            {formatMinutes(minute)}
          </Text>
        </View>
      ))}

      {width > 0
        ? layout.placed.map(({ segment, column }) => {
            const block = blocks.get(segment.key);
            if (!block) return null;
            const self = column === 0;
            return (
              <OverlapBlock
                key={segment.key}
                block={block}
                pxPerMinute={pxPerMinute}
                clashes={self ? overlaps.entries : undefined}
                frame={{
                  top: y(segment.startMinute),
                  left: columnLeft(column),
                  width: self ? SELF_WEIGHT * unit : unit,
                  height: Math.max(MIN_BLOCK, (segment.endMinute - segment.startMinute) * pxPerMinute),
                }}
                onPress={
                  self
                    ? undefined
                    : () =>
                        router.push({
                          pathname: '/event/[id]',
                          params: { id: segment.ruleId, date: segment.occurrenceDate },
                        })
                }
              />
            );
          })
        : null}
    </View>
  );
}
