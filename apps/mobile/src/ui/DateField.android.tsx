import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { formatLocalDate, parseLocalDate } from '@scheduler/core';
import { useMemo, useState } from 'react';
import type { DateFieldProps } from './DateField.types';
import { FormRow } from './FormRow';

const LABEL = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

/**
 * The value shows in the row and the Material dialog opens on tap. Dates travel
 * as UTC midnight because the Material picker counts days in UTC; a local
 * midnight west of Greenwich would land on the day before.
 */
export function DateField({ label, value, onChange }: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const date = useMemo(() => {
    const { year, month, day } = parseLocalDate(value);
    return new Date(Date.UTC(year, month - 1, day));
  }, [value]);

  return (
    <>
      <FormRow label={label} detail={LABEL.format(date)} onPress={() => setOpen(true)} />
      {open ? (
        <DateTimePicker
          value={date}
          mode="date"
          presentation="dialog"
          timeZoneName="UTC"
          onDismiss={() => setOpen(false)}
          onChange={(event, next) => {
            setOpen(false);
            if (event.type !== 'set' || !next) return;
            onChange(
              formatLocalDate({
                year: next.getUTCFullYear(),
                month: next.getUTCMonth() + 1,
                day: next.getUTCDate(),
              }),
            );
          }}
        />
      ) : null}
    </>
  );
}
