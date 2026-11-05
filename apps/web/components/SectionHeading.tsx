import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Reveal } from './Reveal';

/** The eyebrow, title and lead every section opens with. */
export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = 'left',
  tone = 'light',
  accent,
  wide = false,
  id,
}: {
  eyebrow?: string;
  title: ReactNode;
  lead?: ReactNode;
  align?: 'left' | 'center';
  tone?: 'light' | 'dark';
  accent?: string;
  wide?: boolean;
  id?: string;
}) {
  return (
    <Reveal as="header" className={cn('mb-10 sm:mb-16', !wide && 'max-w-[760px]', align === 'center' && 'mx-auto text-center')}>
      {eyebrow && (
        <p className={cn('mb-3.5 text-[15px] font-semibold', tone === 'light' ? 'text-brand' : 'text-[#8fb6ff]')} style={{ color: accent }}>
          {eyebrow}
        </p>
      )}
      <h2
        id={id}
        className={cn(
          'text-[clamp(36px,5.2vw,64px)] leading-[1.02] font-bold tracking-[-0.035em]',
          tone === 'light' ? 'text-ink' : 'text-white',
        )}
      >
        {title}
      </h2>
      {lead && (
        <p
          className={cn(
            'mt-5 max-w-[34em] text-[clamp(18px,1.6vw,21px)] leading-normal',
            align === 'center' && 'mx-auto',
            tone === 'light' ? 'text-ink-2' : 'text-[#b4b6c2]',
          )}
        >
          {lead}
        </p>
      )}
    </Reveal>
  );
}
