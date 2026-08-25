import {
  checklistPreview,
  formatDuration,
  type Activity,
  type ChecklistItem,
  type DaySegment,
} from '@scheduler/core';
import { View } from 'react-native';
import { useTheme } from '@/theme';
import { t } from '@/i18n';
import { Column, Icon, Pressable, Row, Text } from '@/ui';
import { SharedBadge } from '@/features/groups';
import { CardChecklist } from './CardChecklist';
import { cardHeightWithChecklist } from './layout';
import { TimeRail } from './TimeRail';

interface Props {
  segment: DaySegment;
  activity: Activity | undefined;
  overlapping?: boolean;
  checklist?: ChecklistItem[];
  onPress?: () => void;
  onLongPress?: () => void;
}

export function EventCard({
  segment,
  activity,
  overlapping,
  checklist = [],
  onPress,
  onLongPress,
}: Props) {
  const theme = useTheme();
  const ramp = theme.ramp(activity?.color ?? 'graphite');
  const duration = segment.endMinute - segment.startMinute;
  const preview = checklistPreview(checklist, duration);
  const height = cardHeightWithChecklist(duration, preview.shown.length, Boolean(segment.groupId));

  return (
    <Row gap="sm" align="stretch" style={{ minHeight: height }}>
      <TimeRail
        startMinute={segment.startMinute}
        endMinute={segment.endMinute}
        tint={ramp.base}
        continuesFromPrevDay={segment.continuesFromPrevDay}
        continuesToNextDay={segment.continuesToNextDay}
      />

      <Pressable onPress={onPress} onLongPress={onLongPress} style={{ flex: 1 }}>
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            borderRadius: theme.radius.lg,
            backgroundColor: ramp.soft,
            borderWidth: 1,
            borderColor: ramp.border,
            overflow: 'hidden',
          }}
        >
          <View style={{ width: 4, backgroundColor: ramp.base }} />

          <Column gap="xs" justify="center" style={{ flex: 1, padding: theme.spacing.md }}>
            <Row gap="sm" align="center">
              {activity ? <Icon name={activity.symbol} size={16} tint={ramp.text} /> : null}
              <Text variant="headline" numberOfLines={1} style={{ flex: 1 }}>
                {segment.title ?? activity?.name ?? t('today.untitled')}
              </Text>
            </Row>

            <CardChecklist
              items={preview.shown}
              hidden={preview.hidden}
              date={segment.occurrenceDate}
              tint={ramp.base}
            />

            <SharedBadge groupId={segment.groupId} authorId={segment.authorId} />

            <Row gap="sm" align="center">
              <Text variant="caption" color="secondary">
                {formatDuration(duration)}
              </Text>
              {segment.isOverridden ? (
                <Text variant="caption" tint={ramp.text}>
                  {t('today.edited')}
                </Text>
              ) : null}
              {overlapping ? (
                <Row gap="xs" align="center">
                  <Icon name="exclamationmark.triangle.fill" size={11} tint={theme.color.danger} />
                  <Text variant="caption" tint={theme.color.danger}>
                    {t('today.overlaps')}
                  </Text>
                </Row>
              ) : null}
            </Row>
          </Column>
        </View>
      </Pressable>
    </Row>
  );
}
