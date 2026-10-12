'use client';

import { motion } from 'motion/react';
import { cn } from '@/lib/cn';
import { ease } from './Reveal';

/**
 * A thin bar, as in the app's widgets. Inside a Reveal it fills as its section
 * scrolls in; `live` bars follow their value as it changes instead.
 */
export function ProgressBar({
  value,
  tint,
  live = false,
  className,
  trackClassName = 'bg-ink/10',
}: {
  value: number;
  tint: string;
  live?: boolean;
  className?: string;
  trackClassName?: string;
}) {
  const width = `${Math.round(Math.min(Math.max(value, 0), 1) * 1000) / 10}%`;
  return (
    <div className={cn('h-[5px] overflow-hidden rounded-full', trackClassName, className)}>
      <motion.i
        className="block h-full rounded-full"
        style={{ background: tint, width }}
        {...(live
          ? { animate: { width }, transition: { duration: 1, ease: 'linear' } }
          : {
              variants: {
                hidden: { width: '0%' },
                shown: { width, transition: { duration: 1.4, ease, delay: 0.3 } },
              },
            })}
      />
    </div>
  );
}
