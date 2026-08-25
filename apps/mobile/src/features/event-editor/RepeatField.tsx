import { FREQUENCIES, type Frequency } from '@scheduler/core';
import { Column, FormBlock, Segmented } from '@/ui';
import { WeekdayPicker } from './WeekdayPicker';

const LABELS: Record<Frequency, string> = {
  none: 'Once',
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
};

const OPTIONS = FREQUENCIES.map((value) => ({ value, label: LABELS[value] }));

interface Props {
  freq: Frequency;
  byWeekday: number | null;
  onChangeFreq: (freq: Frequency) => void;
  onChangeWeekdays: (mask: number) => void;
}

export function RepeatField({ freq, byWeekday, onChangeFreq, onChangeWeekdays }: Props) {
  return (
    <FormBlock>
      <Column gap="md">
        <Segmented options={OPTIONS} value={freq} onChange={onChangeFreq} />
        {freq === 'weekly' ? (
          <WeekdayPicker value={byWeekday ?? 0} onChange={onChangeWeekdays} />
        ) : null}
      </Column>
    </FormBlock>
  );
}
