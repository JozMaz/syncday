import type { LocalDate, TimelineItem } from '@scheduler/core';
import { FlatList, View } from 'react-native';
import { detailsScopeOf } from '@scheduler/core';
import { useActivities, useCanEdit, useChecklistIndex, useScheduleSource } from '@/hooks';
import { useTheme } from '@/theme';
import { Appear } from '@/ui';
import { EmptyDay } from './EmptyDay';
import { EventPressable } from './EventPressable';
import type { RunEventAction } from './useEventActions';
import { EventCard } from './EventCard';
import { GapRow } from './GapRow';

interface Props {
  date: LocalDate;
  items: TimelineItem[];
  header?: React.ReactElement | null;
  onSelectSegment?: (ruleId: string, date: LocalDate) => void;
  onSelectGap?: (startMinute: number, endMinute: number) => void;
}

export function DayList({
  date,
  items,
  header,
  onSelectSegment,
  onSelectGap,
}: Props) {
  const theme = useTheme();
  const { byId } = useActivities();
  const { rules } = useScheduleSource();
  const checklistFor = useChecklistIndex();
  const canEdit = useCanEdit();

  return (
    <FlatList
      data={items}
      contentInsetAdjustmentBehavior="automatic"
      keyExtractor={(item) => `${date}:${item.key}`}
      ListHeaderComponent={header}
      ListEmptyComponent={<EmptyDay />}
      contentContainerStyle={{
        paddingHorizontal: theme.spacing.lg,
        paddingBottom: theme.spacing.xxl * 3,
        gap: theme.spacing.sm,
      }}
      renderItem={({ item, index }) => {
        const rule =
          item.type === 'gap'
            ? undefined
            : rules.find((candidate) => candidate.id === item.segment.ruleId);

        return (
        <Appear index={index}>
          {item.type === 'gap' ? (
            <GapRow
              startMinute={item.gap.startMinute}
              endMinute={item.gap.endMinute}
              onPress={() => onSelectGap?.(item.gap.startMinute, item.gap.endMinute)}
            />
          ) : (
            <EventPressable
              segment={item.segment}
              activity={byId.get(item.segment.activityId)}
              checklist={checklistFor(
                item.segment.ruleId,
                rule ? detailsScopeOf(rule, item.segment.occurrenceDate) : null,
              )}
              overlapping={item.laneCount > 1}
              repeats={rule ? rule.freq !== 'none' : false}
              canEdit={canEdit(item.segment)}
              onPress={() =>
                onSelectSegment?.(item.segment.ruleId, item.segment.occurrenceDate)
              }
            />
          )}
        </Appear>
        );
      }}
      ItemSeparatorComponent={() => <View style={{ height: 2 }} />}
    />
  );
}
