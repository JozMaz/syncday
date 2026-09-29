import {
  compareLocalDate,
  detailsScopeOf,
  markOf,
  type DaySegment,
  type LocalDate,
  type TimelineItem,
} from '@scheduler/core';
import { FlatList, View } from 'react-native';
import {
  useActivities,
  useCanEdit,
  useChecklistIndex,
  useMarks,
  useScheduleSource,
} from '@/hooks';
import { useTheme } from '@/theme';
import { Appear } from '@/ui';
import { EmptyDay } from './EmptyDay';
import { EventPressable } from './EventPressable';
import { EventCard } from './EventCard';
import { GapRow } from './GapRow';

interface Props {
  date: LocalDate;
  today: LocalDate;
  nowMinute: number;
  items: TimelineItem[];
  conflicts: ReadonlyMap<string, DaySegment[]>;
  hideGroup: boolean;
  header?: React.ReactElement | null;
  onSelectSegment?: (ruleId: string, date: LocalDate) => void;
  onSelectGap?: (startMinute: number, endMinute: number) => void;
  onFillGap?: (startMinute: number, endMinute: number) => void;
}

function progressAt(segment: DaySegment, today: LocalDate, minute: number): number | null {
  if (segment.date !== today) return null;
  if (minute < segment.startMinute || minute >= segment.endMinute) return null;
  return (minute - segment.startMinute) / (segment.endMinute - segment.startMinute);
}

export function DayList({
  date,
  today,
  nowMinute,
  items,
  conflicts,
  hideGroup,
  header,
  onSelectSegment,
  onSelectGap,
  onFillGap,
}: Props) {
  const theme = useTheme();
  const { byId } = useActivities();
  const { rules } = useScheduleSource();
  const checklistFor = useChecklistIndex();
  const canEdit = useCanEdit();
  const marks = useMarks();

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
              onFill={
                onFillGap
                  ? () => onFillGap(item.gap.startMinute, item.gap.endMinute)
                  : undefined
              }
            />
          ) : (
            <EventPressable
              segment={item.segment}
              activity={byId.get(item.segment.activityId)}
              checklist={checklistFor(
                item.segment.ruleId,
                rule ? detailsScopeOf(rule, item.segment.occurrenceDate) : null,
              )}
              conflicts={conflicts.get(item.segment.key)}
              hideGroup={hideGroup}
              repeats={rule ? rule.freq !== 'none' : false}
              canEdit={canEdit(item.segment)}
              mark={markOf(marks, item.segment.ruleId, item.segment.occurrenceDate)}
              markable={compareLocalDate(item.segment.occurrenceDate, today) <= 0}
              nowProgress={progressAt(item.segment, today, nowMinute)}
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
