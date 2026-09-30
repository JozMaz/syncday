import { MINUTES_PER_DAY, type DaySegment } from '@scheduler/core';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { EventCard } from '@/features/today';
import { useActivities } from '@/hooks';
import type { EventFormState } from './useEventForm';

function segmentFrom(state: EventFormState): DaySegment {
  const end = state.startMinute + state.durationMin;
  return {
    key: 'preview',
    occurrenceKey: 'preview',
    ruleId: 'preview',
    activityId: state.activityId,
    date: state.startDate,
    occurrenceDate: state.startDate,
    startMinute: state.startMinute,
    endMinute: Math.min(end, MINUTES_PER_DAY),
    title: state.title.trim() || null,
    notes: null,
    priority: state.priority,
    isOverridden: false,
    groupId: state.groupId,
    authorId: null,
    assigneeId: state.assigneeId,
    continuesFromPrevDay: false,
    continuesToNextDay: end > MINUTES_PER_DAY,
  };
}

const noop = () => undefined;

/** The card exactly as the day will draw it, redrawn with every change. */
export function EditorPreview({ state }: { state: EventFormState }) {
  const { byId } = useActivities();

  return (
    <View pointerEvents="none">
      <Animated.View key={state.activityId} entering={FadeIn.duration(220)}>
        <EventCard
          segment={segmentFrom(state)}
          activity={byId.get(state.activityId)}
          onToggleDone={noop}
        />
      </Animated.View>
    </View>
  );
}
