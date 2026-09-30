import { formatMinutes } from '@scheduler/core';
import { t } from '@/i18n';
import { FormBlock, Segmented } from '@/ui';

export type LengthChoice = 'untilEnd' | '30' | '60' | '90';

interface Props {
  value: LengthChoice;
  onChange: (choice: LengthChoice) => void;
  /** Local time the event ends, offered first when the session belongs to one. */
  endMinute: number | null;
}

/** How long an unbroken session runs: to the end of the event, or a set length. */
export function ContinuousLength({ value, onChange, endMinute }: Props) {
  const options = [
    ...(endMinute !== null
      ? [{ value: 'untilEnd' as const, label: t('focus.until', { time: formatMinutes(endMinute) }) }]
      : []),
    { value: '30' as const, label: t('focus.minutes', { minutes: 30 }) },
    { value: '60' as const, label: t('focus.minutes', { minutes: 60 }) },
    { value: '90' as const, label: t('focus.minutes', { minutes: 90 }) },
  ];

  return (
    <FormBlock>
      <Segmented options={options} value={value} onChange={onChange} />
    </FormBlock>
  );
}
