import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { dayViewLayout } from './dayViewLayout';
import { HourGrid } from './HourGrid';
import { OverlapBlock } from './OverlapBlock';
import type { EventOverlaps } from './useEventOverlaps';

const LABEL_WIDTH = 44;
const GAP = 4;
const TARGET_HEIGHT = 300;
const MIN_BLOCK = 22;
/** The event's own column; its name is already the screen title. */
const SELF_SHARE = 0.3;
/** Two clash columns in full and a sliver of the next, which says there is more to scroll to. */
const VISIBLE_COLUMNS = 2.2;

/**
 * A slice of the day, drawn like the calendar: time runs down, the event fixed
 * on the left and whatever clashes with it side by side at the same height,
 * scrolling sideways when there are more than two columns of them.
 */
export function OverlapDayView({ overlaps }: { overlaps: EventOverlaps }) {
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
  const blockHeight = (start: number, end: number) => Math.max(MIN_BLOCK, (end - start) * pxPerMinute);

  const track = Math.max(0, width - LABEL_WIDTH);
  const selfWidth = track * SELF_SHARE;
  const area = track - selfWidth - GAP;
  const clashColumns = layout.columns - 1;
  const scrolls = clashColumns > 2;
  const column = scrolls
    ? (area - GAP * 2) / VISIBLE_COLUMNS
    : (area - GAP * (clashColumns - 1)) / clashColumns;

  const self = overlaps.self;
  const entries = new Map(overlaps.entries.map((entry) => [entry.segment.key, entry]));
  const clashes = layout.placed.filter((item) => item.column > 0);

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={{ height: height + 8 }}>
      <HourGrid hours={layout.hours} y={y} labelWidth={LABEL_WIDTH} />

      {width > 0 ? (
        <>
          <OverlapBlock
            block={self}
            pxPerMinute={pxPerMinute}
            clashes={overlaps.entries}
            frame={{
              top: y(self.segment.startMinute),
              left: LABEL_WIDTH,
              width: selfWidth,
              height: blockHeight(self.segment.startMinute, self.segment.endMinute),
            }}
          />

          <ScrollView
            horizontal
            nestedScrollEnabled
            scrollEnabled={scrolls}
            showsHorizontalScrollIndicator={false}
            snapToInterval={column + GAP}
            decelerationRate="fast"
            style={{ position: 'absolute', top: 0, bottom: 0, left: LABEL_WIDTH + selfWidth + GAP, right: 0 }}
            contentContainerStyle={{ width: clashColumns * column + (clashColumns - 1) * GAP, height }}
          >
            {clashes.map(({ segment, column: index }) => {
              const entry = entries.get(segment.key);
              if (!entry) return null;
              return (
                <OverlapBlock
                  key={segment.key}
                  block={entry}
                  pxPerMinute={pxPerMinute}
                  frame={{
                    top: y(segment.startMinute),
                    left: (index - 1) * (column + GAP),
                    width: column,
                    height: blockHeight(segment.startMinute, segment.endMinute),
                  }}
                  onPress={() =>
                    router.push({
                      pathname: '/event/[id]',
                      params: { id: segment.ruleId, date: segment.occurrenceDate },
                    })
                  }
                />
              );
            })}
          </ScrollView>
        </>
      ) : null}
    </View>
  );
}
