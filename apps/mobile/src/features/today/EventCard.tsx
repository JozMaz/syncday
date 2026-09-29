import {
  checklistPreview,
  formatDuration,
  type Activity,
  type ChecklistItem,
  type DaySegment,
  type MarkOutcome,
} from '@scheduler/core';
import { View } from 'react-native';
import { glow, useTheme, withAlpha } from '@/theme';
import { t } from '@/i18n';
import { AnimatedCheck, Column, Pressable, Row, Text } from '@/ui';
import { RsvpTag } from '@/features/club';
import { SharedBadge } from '@/features/groups';
import { AssigneeTag } from './AssigneeTag';
import { CardChecklist } from './CardChecklist';
import { CardTitleRow } from './CardTitleRow';
import { cardStyle, STRIPE_WIDTH } from './cardStyle';
import { ConflictNote } from './ConflictNote';
import { cardHeightWithChecklist } from './layout';
import { NowFill } from './NowFill';
import { TimeRail } from './TimeRail';

interface Props {
  segment: DaySegment;
  activity: Activity | undefined;
  conflicts?: readonly DaySegment[];
  /** Inside one group's view its name on every card would only repeat itself. */
  hideGroup?: boolean;
  checklist?: ChecklistItem[];
  mark?: MarkOutcome | null;
  /** How far through the event we are, when it is the one happening now. */
  nowProgress?: number | null;
  onPress?: () => void;
  onLongPress?: () => void;
  onToggleDone?: () => void;
}

export function EventCard({
  segment,
  activity,
  conflicts,
  hideGroup,
  checklist = [],
  mark = null,
  nowProgress = null,
  onPress,
  onLongPress,
  onToggleDone,
}: Props) {
  const theme = useTheme();
  const ramp = theme.ramp(activity?.color ?? 'graphite');
  const duration = segment.endMinute - segment.startMinute;
  const preview = checklistPreview(checklist, duration);
  const height = cardHeightWithChecklist(duration, preview.shown.length, Boolean(segment.groupId));
  const isNow = nowProgress !== null;
  const style = cardStyle(ramp, { priority: segment.priority, mark, isNow });

  return (
    <Row gap="sm" align="stretch" style={{ minHeight: height, opacity: style.opacity }}>
      <TimeRail
        startMinute={segment.startMinute}
        endMinute={segment.endMinute}
        tint={ramp.base}
        continuesFromPrevDay={segment.continuesFromPrevDay}
        continuesToNextDay={segment.continuesToNextDay}
      />

      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        scaleOnPress
        dimOnPress={false}
        style={{
          flex: 1,
          borderRadius: theme.radius.lg,
          ...glow({ color: style.glow, opacity: 0.35, radius: 10, offsetY: 4 }),
        }}
      >
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            borderRadius: theme.radius.lg,
            backgroundColor: style.background,
            borderWidth: style.borderWidth,
            borderColor: style.borderColor,
            overflow: 'hidden',
          }}
        >
          {isNow && !mark ? <NowFill progress={nowProgress} tint={ramp.base} /> : null}
          <View style={{ width: STRIPE_WIDTH, backgroundColor: ramp.base }} />

          <Column gap="xs" justify="center" style={{ flex: 1, padding: theme.spacing.md }}>
            <CardTitleRow title={segment.title} activity={activity} ramp={ramp} style={style} />

            <CardChecklist
              items={preview.shown}
              hidden={preview.hidden}
              date={segment.occurrenceDate}
              tint={ramp.base}
            />

            <SharedBadge groupId={segment.groupId} authorId={segment.authorId} hideGroup={hideGroup} />
            <AssigneeTag assigneeId={segment.assigneeId} />
            {segment.groupId ? <RsvpTag ruleId={segment.ruleId} date={segment.occurrenceDate} /> : null}

            <Row gap="sm" align="center">
              <Text variant="caption" color="secondary">
                {formatDuration(duration)}
              </Text>
              {segment.isOverridden ? (
                <Text variant="caption" tint={ramp.text}>
                  {t('today.edited')}
                </Text>
              ) : null}
              <ConflictNote conflicts={conflicts} />
            </Row>
          </Column>

          {onToggleDone ? (
            <View style={{ justifyContent: 'center', paddingRight: theme.spacing.md }}>
              <AnimatedCheck
                done={mark === 'done'}
                onToggle={onToggleDone}
                tint={ramp.base}
                onTint={ramp.onBase}
                ring={ramp.base}
                hollow={withAlpha(theme.color.surface, 0.75)}
              />
            </View>
          ) : null}
        </View>
      </Pressable>
    </Row>
  );
}
