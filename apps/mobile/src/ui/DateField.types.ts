import type { LocalDate } from '@scheduler/core';

export interface DateFieldProps {
  label: string;
  value: LocalDate;
  onChange: (date: LocalDate) => void;
}
