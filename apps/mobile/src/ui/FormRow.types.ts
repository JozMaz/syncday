import type { ReactNode } from 'react';

export interface FormRowProps {
  label?: string;
  detail?: string;
  children?: ReactNode;
  onPress?: () => void;
  showChevron?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  align?: 'center' | 'flex-start';
}

export interface FormBlockProps {
  children: ReactNode;
  title?: string;
}
