import type { Minutes } from '@scheduler/core';

export interface TimeFieldProps {
  label: string;
  value: Minutes;
  onChange: (minute: Minutes) => void;
}
