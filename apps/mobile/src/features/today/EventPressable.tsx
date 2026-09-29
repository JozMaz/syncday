import type { Activity, ChecklistItem, DaySegment, MarkOutcome } from '@scheduler/core';
import { useRef } from 'react';
import { View } from 'react-native';
import { EventCard } from './EventCard';
import { useDoneToggle } from './useDoneToggle';
import { useEventPreview, useMeasure } from './EventPreviewContext';

interface Props {
  segment: DaySegment;
  activity: Activity | undefined;
  checklist: ChecklistItem[];
  conflicts: readonly DaySegment[] | undefined;
  hideGroup: boolean;
  repeats: boolean;
  canEdit: boolean;
  mark: MarkOutcome | null;
  /** False for a day still ahead: nothing there can be done yet. */
  markable: boolean;
  nowProgress: number | null;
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
  conflicts,
  hideGroup,
  repeats,
  canEdit,
  mark,
  markable,
  nowProgress,
  onPress,
}: Props) {
  const host = useRef<View>(null);
  const measure = useMeasure();
  const { open } = useEventPreview();
  const { ruleId, occurrenceDate } = segment;

  const done = useDoneToggle(segment, mark);

  const card = (interactive: boolean) => (
    <EventCard
      segment={segment}
      activity={activity}
      checklist={checklist}
      conflicts={conflicts}
      hideGroup={hideGroup}
      mark={done.mark}
      nowProgress={nowProgress}
      onPress={interactive ? onPress : undefined}
      onLongPress={interactive ? () => void lift() : undefined}
      onToggleDone={markable ? done.toggle : undefined}
    />
  );

  const lift = async () => {
    const rect = await measure(host.current);
    if (!rect) return;

    open({
      ruleId,
      date: occurrenceDate,
      repeats,
      canEdit,
      mark: markable ? done.mark : undefined,
      rect,
      render: () => card(false),
    });
  };

  return (
    <View ref={host} collapsable={false}>
      {card(true)}
    </View>
  );
}
