import { WEEKDAY_MASK_ALL, type Frequency } from '@scheduler/core';
import { useSettings } from '@/hooks';
import { t } from '@/i18n';
import { Column, DayPicker, Segmented } from '@/ui';

type Mode = 'none' | 'days' | 'monthly';

const OPTIONS: { value: Mode; label: string }[] = [
  { value: 'none', label: t('repeat.once') },
  { value: 'days', label: t('repeat.days') },
  { value: 'monthly', label: t('repeat.monthly') },
];

export interface RepeatChange {
  freq: Frequency;
  byWeekday: number | null;
}

interface Props {
  freq: Frequency;
  byWeekday: number | null;
  /** The weekday of the start date, which a fresh weekly repeat begins from. */
  startWeekday: number;
  onChange: (change: RepeatChange) => void;
}

const modeOf = (freq: Frequency): Mode =>
  freq === 'daily' || freq === 'weekly' ? 'days' : freq;

/**
 * Daily and weekly are one choice here: which days it comes round on. Every
 * day ticked is stored as a daily rule, anything less as a weekly one.
 */
export function RepeatField({ freq, byWeekday, startWeekday, onChange }: Props) {
  const { weekStart } = useSettings();
  const mode = modeOf(freq);
  const mask = freq === 'daily' ? WEEKDAY_MASK_ALL : (byWeekday ?? 1 << startWeekday);

  const pickDays = (next: number) =>
    onChange(
      next === WEEKDAY_MASK_ALL
        ? { freq: 'daily', byWeekday: null }
        : { freq: 'weekly', byWeekday: next },
    );

  const pickMode = (next: Mode) => {
    if (next === 'days') pickDays(WEEKDAY_MASK_ALL);
    else onChange({ freq: next, byWeekday: null });
  };

  return (
    <Column gap="lg">
      <Segmented options={OPTIONS} value={mode} onChange={pickMode} />
      {mode === 'days' ? (
        <DayPicker value={mask} onChange={pickDays} weekStart={weekStart} />
      ) : null}
    </Column>
  );
}
