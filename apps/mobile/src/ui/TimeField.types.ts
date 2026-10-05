import type { Minutes } from '@syncday/core';

export interface TimeFieldProps {
  label: string;
  value: Minutes;
  onChange: (minute: Minutes) => void;
}
