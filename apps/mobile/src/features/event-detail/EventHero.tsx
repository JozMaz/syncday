import type { Activity, MarkOutcome, Occurrence } from '@scheduler/core';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme, withAlpha } from '@/theme';
import { Column, Icon, Row, Text } from '@/ui';
import { HeroStatus } from './HeroStatus';

interface Props {
  title: string;
  activity: Activity | undefined;
  range: string;
  duration: string;
  repeat: string;
  dateLabel: string | null;
  /** Null when the series is shown rather than one day of it. */
  occurrence: Occurrence | null;
  mark: MarkOutcome | null;
  /** Names the group and who added the event, when it is not a personal one. */
  shared?: ReactNode;
}

const BADGE = 30;
const WATERMARK = 160;

export function EventHero({
  title,
  activity,
  range,
  duration,
  repeat,
  dateLabel,
  occurrence,
  mark,
  shared,
}: Props) {
  const theme = useTheme();
  const ramp = theme.ramp(activity?.color ?? 'graphite');
  const symbol = activity?.symbol ?? 'circle.fill';

  return (
    <View
      style={{
        borderRadius: theme.radius.xl,
        backgroundColor: ramp.soft,
        borderWidth: 1,
        borderColor: ramp.border,
        padding: theme.spacing.lg,
        overflow: 'hidden',
      }}
    >
      <View
        pointerEvents="none"
        style={{ position: 'absolute', right: -28, top: -24, transform: [{ rotate: '-12deg' }] }}
      >
        <Icon name={symbol} size={WATERMARK} tint={withAlpha(ramp.base, 0.13)} />
      </View>

      <Column gap="md">
        <Row gap="sm" align="center">
          <View
            style={{
              width: BADGE,
              height: BADGE,
              borderRadius: theme.radius.sm,
              backgroundColor: ramp.base,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name={symbol} size={15} tint={ramp.onBase} effect="bounce" />
          </View>
          <Text variant="caption" tint={ramp.text} numberOfLines={1} style={{ flex: 1 }}>
            {(activity?.name ?? '').toUpperCase()}
          </Text>
        </Row>

        <Column gap="xs">
          <Text variant="display" numberOfLines={3}>
            {title}
          </Text>
          <Text variant="headline" color="secondary">
            {range} · {duration}
          </Text>
          <Text variant="caption" color="secondary">
            {dateLabel ? `${dateLabel} · ${repeat}` : repeat}
          </Text>
        </Column>

        {occurrence ? <HeroStatus occurrence={occurrence} mark={mark} ramp={ramp} /> : null}
        {shared}
      </Column>
    </View>
  );
}
