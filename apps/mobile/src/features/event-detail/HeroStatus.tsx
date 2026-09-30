import {
  MINUTES_PER_DAY,
  formatDuration,
  phaseOf,
  type MarkOutcome,
  type Occurrence,
  type OccurrencePhase,
} from '@scheduler/core';
import { useNow, useSettings } from '@/hooks';
import { t } from '@/i18n';
import type { Ramp } from '@/theme';
import { Column, Icon, ProgressBar, Row, Text } from '@/ui';

interface Props {
  occurrence: Occurrence;
  mark: MarkOutcome | null;
  ramp: Ramp;
}

function describe(phase: OccurrencePhase): { icon: string; label: string } {
  switch (phase.phase) {
    case 'upcoming': {
      const days = Math.floor(phase.minutesUntil / MINUTES_PER_DAY);
      if (days === 0) {
        const duration = formatDuration(phase.minutesUntil);
        return { icon: 'clock', label: t('event.startsIn', { duration }) };
      }
      const label = days === 1 ? t('event.tomorrow') : t('event.startsInDays', { days });
      return { icon: 'calendar', label };
    }
    case 'running': {
      const duration = formatDuration(phase.minutesLeft);
      return { icon: 'circle.fill', label: t('event.timeLeft', { duration }) };
    }
    case 'ended': {
      if (phase.minutesAgo >= MINUTES_PER_DAY) {
        return { icon: 'circle.dashed', label: t('event.notMarked') };
      }
      const duration = formatDuration(phase.minutesAgo);
      return { icon: 'clock.arrow.circlepath', label: t('event.endedAgo', { duration }) };
    }
  }
}

/** Where this occurrence stands right now: counting down, under way, or behind you. */
export function HeroStatus({ occurrence, mark, ramp }: Props) {
  const { timeZone } = useSettings();
  const phase = phaseOf(occurrence, useNow(timeZone));

  if (mark) {
    return (
      <Row gap="xs" align="center">
        <Icon
          name={mark === 'done' ? 'checkmark.circle.fill' : 'forward.end.fill'}
          size={15}
          tint={ramp.text}
          effect="bounce"
          trigger={mark}
        />
        <Text variant="callout" tint={ramp.text}>
          {mark === 'done' ? t('event.done') : t('event.skipped')}
        </Text>
      </Row>
    );
  }

  const { icon, label } = describe(phase);
  const running = phase.phase === 'running';

  return (
    <Column gap="sm">
      <Row gap="xs" align="center">
        <Icon
          name={icon}
          size={running ? 9 : 14}
          tint={ramp.text}
          effect={running ? 'pulse' : undefined}
        />
        <Text variant="callout" tint={ramp.text}>
          {label}
        </Text>
      </Row>
      {running ? <ProgressBar value={phase.progress} tint={ramp.base} track={ramp.border} /> : null}
    </Column>
  );
}
