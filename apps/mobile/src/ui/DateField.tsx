import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { formatLocalDate, parseLocalDate } from '@scheduler/core';
import { useMemo } from 'react';
import { FormRow } from './FormRow';
import type { DateFieldProps } from './DateField.types';

export function DateField({ label, value, onChange }: DateFieldProps) {
  const date = useMemo(() => {
    const { year, month, day } = parseLocalDate(value);
    return new Date(year, month - 1, day);
  }, [value]);

  return (
    <FormRow label={label}>
      <DateTimePicker
        value={date}
        mode="date"
        display="compact"
        style={{ width: 132 }}
        onValueChange={(_event, next) =>
          onChange(
            formatLocalDate({
              year: next.getFullYear(),
              month: next.getMonth() + 1,
              day: next.getDate(),
            }),
          )
        }
      />
    </FormRow>
  );
}
