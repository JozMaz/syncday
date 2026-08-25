import type { Activity } from '@scheduler/core';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme } from '@/theme';
import { Column, FormGroup, FormRow, Icon, Row, Text } from '@/ui';

interface Props {
  title: string;
  activity: Activity | undefined;
  range: string;
  duration: string;
  repeat: string;
  dateLabel: string | null;
  /** Names the group and who added the event, when it is not a personal one. */
  shared?: ReactNode;
}

const TILE = 56;

export function EventSummary({
  title,
  activity,
  range,
  duration,
  repeat,
  dateLabel,
  shared,
}: Props) {
  const theme = useTheme();
  const ramp = theme.ramp(activity?.color ?? 'graphite');

  return (
    <Column gap="lg">
      <Row gap="md" align="center">
        <View
          style={{
            width: TILE,
            height: TILE,
            borderRadius: theme.radius.lg,
            backgroundColor: ramp.soft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={activity?.symbol ?? 'circle.fill'} size={26} tint={ramp.text} />
        </View>

        <Column gap="xs" style={{ flex: 1 }}>
          <Text variant="title" numberOfLines={2}>
            {title}
          </Text>
          <Text variant="callout" color="secondary">
            {range}
          </Text>
          {shared}
        </Column>
      </Row>

      <FormGroup>
        {dateLabel ? <FormRow label="Date" detail={dateLabel} /> : null}
        <FormRow label="Duration" detail={duration} />
        <FormRow label="Repeat" detail={repeat} />
      </FormGroup>
    </Column>
  );
}
