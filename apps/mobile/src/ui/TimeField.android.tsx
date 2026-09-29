import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useMemo, useState } from 'react';
import { FormRow } from './FormRow';
import type { TimeFieldProps } from './TimeField.types';

const LABEL = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const IS_24_HOUR = LABEL.resolvedOptions().hour12 !== true;

/** The time shows in the row; the Material clock dialog opens on tap. */
export function TimeField({ label, value, onChange }: TimeFieldProps) {
  const [open, setOpen] = useState(false);
  const date = useMemo(() => {
    const next = new Date();
    next.setHours(Math.floor(value / 60), value % 60, 0, 0);
    return next;
  }, [value]);

  return (
    <>
      <FormRow label={label} detail={LABEL.format(date)} onPress={() => setOpen(true)} />
      {open ? (
        <DateTimePicker
          value={date}
          mode="time"
          is24Hour={IS_24_HOUR}
          presentation="dialog"
          onDismiss={() => setOpen(false)}
          onChange={(event, next) => {
            setOpen(false);
            if (event.type !== 'set' || !next) return;
            onChange(next.getHours() * 60 + next.getMinutes());
          }}
        />
      ) : null}
    </>
  );
}
