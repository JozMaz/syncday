import type { Activity, ChecklistItem, DaySegment } from '@scheduler/core';
import { useRef } from 'react';
import { View } from 'react-native';
import { EventCard } from './EventCard';
import { useEventPreview, useMeasure } from './EventPreviewContext';

interface Props {
  segment: DaySegment;
  activity: Activity | undefined;
  checklist: ChecklistItem[];
  overlapping: boolean;
  repeats: boolean;
  canEdit: boolean;
  onPress: () => void;
}

/**
 * Holds the card and, on a long press, measures it so the overlay can lift an
 * identical copy into exactly the same place.
 */
export function EventPressable({
  segment,
  activity,
  checklist,
  overlapping,
  repeats,
  canEdit,
  onPress,
}: Props) {
  const host = useRef<View>(null);
  const measure = useMeasure();
  const { open } = useEventPreview();

  const lift = async () => {
    const rect = await measure(host.current);
    if (!rect) return;

    open({
      ruleId: segment.ruleId,
      date: segment.occurrenceDate,
      repeats,
      canEdit,
      rect,
      render: () => (
        <EventCard
          segment={segment}
          activity={activity}
          checklist={checklist}
          overlapping={overlapping}
        />
      ),
    });
  };

  return (
    <View ref={host} collapsable={false}>
      <EventCard
        segment={segment}
        activity={activity}
        checklist={checklist}
        overlapping={overlapping}
        onPress={onPress}
        onLongPress={() => void lift()}
      />
    </View>
  );
}
