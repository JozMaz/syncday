import { WEEKDAY_MASK_ALL } from '@scheduler/core';
import { useSettings } from '@/hooks';
import { t } from '@/i18n';
import { DayPicker, Section } from '@/ui';

interface Props {
  value: number | null;
  onChange: (byWeekday: number | null) => void;
}

/** Every day is stored as no mask at all, the same as a habit from before days existed. */
export function HabitDaysField({ value, onChange }: Props) {
  const { weekStart } = useSettings();

  return (
    <Section title={t('habits.days')}>
      <DayPicker
        value={value ?? WEEKDAY_MASK_ALL}
        onChange={(mask) => onChange(mask === WEEKDAY_MASK_ALL ? null : mask)}
        weekStart={weekStart}
        hint={t('habits.daysHint')}
      />
    </Section>
  );
}
