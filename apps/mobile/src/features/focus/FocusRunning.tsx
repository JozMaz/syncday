import { currentStep, formatClock, isContinuous, remainingMs } from '@scheduler/core';
import { useEffect } from 'react';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Column, Icon, Ring, Text } from '@/ui';
import { FocusControls } from './FocusControls';
import type { FocusSession } from './focusStore';
import { RoundDots } from './RoundDots';
import { useClock } from './useClock';

interface Props {
  session: FocusSession;
  onPause: () => void;
  onResume: () => void;
  onSkip: () => void;
  onStop: () => void;
  onTick: () => void;
}

export function FocusRunning({ session, onPause, onResume, onSkip, onStop, onTick }: Props) {
  const theme = useTheme();
  const { state } = session;
  const paused = state.pausedRemainingMs !== null;
  const now = useClock(!paused);
  const step = currentStep(state);
  const left = remainingMs(state, now);
  const length = step.minutes * 60_000;
  const onBreak = step.phase !== 'focus';
  const ramp = theme.ramp(onBreak ? 'mint' : session.color);

  const ranOut = !paused && left === 0;

  useEffect(() => {
    if (ranOut) onTick();
  }, [ranOut, onTick]);

  const continuous = isContinuous(state.config);
  const doneRounds = step.phase === 'focus' ? step.round - 1 : step.round;
  const label = onBreak
    ? step.phase === 'longBreak'
      ? t('focus.longBreak')
      : t('focus.break')
    : continuous
      ? t('focus.noBreaks')
      : t('focus.round', { round: step.round, rounds: state.config.rounds });

  return (
    <Column gap="xl" align="center">
      <Text variant="headline" color="secondary">
        {session.title}
      </Text>

      <Ring progress={1 - left / length} size={260} thickness={14} tint={ramp.base} track={ramp.soft}>
        <Column gap="xs" align="center">
          <Icon
            name={onBreak ? 'cup.and.saucer.fill' : session.symbol}
            size={26}
            tint={ramp.text}
            effect={paused ? undefined : 'pulse'}
            trigger={step.phase}
          />
          <Text variant="display" style={{ fontSize: 54, lineHeight: 62, fontVariant: ['tabular-nums'] }}>
            {formatClock(left)}
          </Text>
          <Text variant="caption" color="secondary">
            {paused ? t('focus.paused') : label}
          </Text>
        </Column>
      </Ring>

      {continuous ? null : (
        <RoundDots rounds={state.config.rounds} done={doneRounds} tint={ramp.base} track={ramp.soft} />
      )}

      <FocusControls
        paused={paused}
        tint={ramp.base}
        onToggle={paused ? onResume : onPause}
        onSkip={onSkip}
        onStop={onStop}
      />
    </Column>
  );
}
