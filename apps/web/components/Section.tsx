import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Container } from './Container';

const tones = {
  paper: '',
  gray: 'bg-paper-2',
  night: 'bg-night text-[#f5f5f7]',
};

/**
 * A band of the page, in one of three backgrounds, holding a container. It
 * clips rather than hides overflow, which would stop sticky children sticking.
 */
export function Section({
  id,
  tone = 'paper',
  className,
  label,
  children,
}: {
  id?: string;
  tone?: keyof typeof tones;
  className?: string;
  label?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-label={label} className={cn('relative overflow-clip py-20 sm:py-28 lg:py-36', tones[tone], className)}>
      <Container>{children}</Container>
    </section>
  );
}
