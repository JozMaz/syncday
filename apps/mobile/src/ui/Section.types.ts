import type { ReactNode } from 'react';

export interface SectionProps {
  title?: string;
  footer?: string;
  children: ReactNode;
}
