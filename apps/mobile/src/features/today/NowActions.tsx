import type { Activity, DaySegment, LocalDate } from '@scheduler/core';
import { toInstant } from '@scheduler/core';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useEntitlement } from '@/entitlements';
import { usePaywall } from '@/features/premium';
import { t } from '@/i18n';
import { rampFor, type Ramp } from '@/theme';
import { Icon, Pressable, Row, Text } from '@/ui';
import { hasTimer, showTimer, type TimerActivityProps } from '@/widgets';

interface Props {
  segment: DaySegment;
  activity: Activity | undefined;
  ramp: Ramp;
  timeZone: string;
}

function Chip({ symbol, label, ramp, active, onPress }: {
  symbol: string;
  label: string;
  ramp: Ramp;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      haptic="light"
      scaleOnPress
      dimOnPress={false}
      style={{
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 7,
        backgroundColor: active ? ramp.base : ramp.soft,
        borderWidth: 1,
        borderColor: active ? ramp.base : ramp.border,
      }}
    >
      <Row gap="xs" align="center">
        <Icon name={symbol} size={13} tint={active ? ramp.onBase : ramp.text} effect="bounce" trigger={active} />
        <Text variant="caption" tint={active ? ramp.onBase : ramp.text}>
          {label}
        </Text>
      </Row>
    </Pressable>
  );
}

function eventTimer(segment: DaySegment, activity: Activity | undefined, date: LocalDate, timeZone: string): TimerActivityProps {
  const color = activity?.color ?? 'graphite';
  return {
    title: segment.title ?? activity?.name ?? t('today.untitled'),
    label: t('today.now'),
    symbol: (activity?.symbol ?? 'clock.fill') as TimerActivityProps['symbol'],
    tone: { light: rampFor(color, 'light').base, dark: rampFor(color, 'dark').base },
    startsAt: toInstant(date, segment.startMinute, timeZone).getTime(),
    endsAt: toInstant(date, segment.endMinute, timeZone).getTime(),
    pausedLabel: null,
  };
}

/** Starting a focus round on what is happening now, or pinning it to the Lock Screen. */
export function NowActions({ segment, activity, ramp, timeZone }: Props) {
  const router = useRouter();
  const { can } = useEntitlement();
  const openPaywall = usePaywall();
  const [pinned, setPinned] = useState(() => hasTimer('event'));

  const focus = () =>
    router.push({
      pathname: '/focus',
      params: {
        ruleId: segment.ruleId,
        activityId: segment.activityId,
        title: segment.title ?? activity?.name ?? '',
        endsAt: String(toInstant(segment.date, segment.endMinute, timeZone).getTime()),
      },
    });

  const pin = async () => {
    if (!can('liveActivity')) return openPaywall('liveActivity');
    await showTimer('event', pinned ? null : eventTimer(segment, activity, segment.date, timeZone));
    setPinned(!pinned);
  };

  return (
    <Row gap="sm">
      <Chip symbol="timer" label={t('focus.action')} ramp={ramp} onPress={focus} />
      <Chip
        symbol="lock.iphone"
        label={t('focus.lockScreen')}
        ramp={ramp}
        active={pinned}
        onPress={() => void pin()}
      />
    </Row>
  );
}
