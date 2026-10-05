import type { LocalDate } from '@syncday/core';

export interface DateFieldProps {
  label: string;
  value: LocalDate;
  onChange: (date: LocalDate) => void;
}
