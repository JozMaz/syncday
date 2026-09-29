import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useMemo } from 'react';
import { FormRow } from './FormRow';
import type { TimeFieldProps } from './TimeField.types';

const BASE_DAY = '2026-01-01';

export function TimeField({ label, value, onChange }: TimeFieldProps) {
  const date = useMemo(() => {
    const next = new Date(`${BASE_DAY}T00:00:00`);
    next.setHours(Math.floor(value / 60), value % 60, 0, 0);
    return next;
  }, [value]);

  return (
    <FormRow label={label}>
      <DateTimePicker
        value={date}
        mode="time"
        display="compact"
        style={{ width: 92 }}
        onValueChange={(_event, next) => onChange(next.getHours() * 60 + next.getMinutes())}
      />
    </FormRow>
  );
}
