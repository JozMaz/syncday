import type { Minutes } from '@dayo/core';

export interface TimeFieldProps {
  label: string;
  value: Minutes;
  onChange: (minute: Minutes) => void;
}
