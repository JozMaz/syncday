'use client';

import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef, type ReactNode } from 'react';

/**
 * The line a calendar draws for now, running down the story as it's read. The
 * dashed rail is the time ahead; the solid line and its dot are how far you've got.
 */
export function DayRail({ accent, children }: { accent: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 62%', 'end 62%'] });
  const reach = useTransform(scrollYProgress, [0, 1], reduced ? ['100%', '100%'] : ['0%', '100%']);

  return (
    <div ref={ref} className="relative">
      <div aria-hidden="true" className="absolute inset-y-0 left-[3px] border-l border-dashed border-ink/15 lg:left-[135px]" />
      <motion.div
        aria-hidden="true"
        className="absolute top-0 left-[3px] w-[2px] -translate-x-[0.5px] rounded-full lg:left-[135px]"
        style={{ height: reach, background: accent }}
      />
      <motion.span
        aria-hidden="true"
        className="absolute left-[3px] z-[1] size-[11px] -translate-x-[4.5px] -translate-y-1/2 rounded-full ring-4 ring-paper-2 lg:left-[135px]"
        style={{ top: reach, background: accent }}
      />
      {children}
    </div>
  );
}
