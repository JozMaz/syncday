import type { LocalDate } from '@dayo/core';

export interface DateFieldProps {
  label: string;
  value: LocalDate;
  onChange: (date: LocalDate) => void;
}
