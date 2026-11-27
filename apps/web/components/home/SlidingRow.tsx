'use client';

import { motion } from 'motion/react';
import { useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { useStripSwiper } from './useStripSwiper';

const TRAVEL = 56;
const GENTLE = [0.37, 0, 0.63, 1] as const;

const still = 'max-lg:transform-none! max-lg:opacity-100! motion-reduce:transform-none! motion-reduce:opacity-100!';

/**
 * A grid whose cards all slide in once it's on screen, and below `lg` a strip to
 * drag. Its classes stand in for Swiper's stylesheet, which sits outside
 * Tailwind's layers and would beat the grid.
 */
export function SlidingRow({ children }: { children: ReactNode }) {
  const strip = useRef<HTMLDivElement>(null);
  useStripSwiper(strip);

  return (
    <div ref={strip} className="-mx-5 sm:-mx-8 lg:mx-0">
      <motion.ul
        className="swiper-wrapper flex overflow-x-auto px-5 py-2 [scrollbar-width:none] sm:px-8 lg:grid lg:grid-cols-5 lg:gap-5 lg:overflow-visible lg:px-0 lg:pt-5"
        initial="hidden"
        whileInView="shown"
        viewport={{ once: true, amount: 0.2 }}
      >
        {children}
      </motion.ul>
    </div>
  );
}

/**
 * Odd cards arrive from above and even ones from below, starting slowly so the
 * first sight of them stays calm. Animating `transform` rather than `y` lets the
 * browser run it away from the main thread. They stay still where it's a strip
 * to swipe.
 */
export function SlidingCard({ index, className, children }: { index: number; className?: string; children: ReactNode }) {
  return (
    <motion.li
      className={cn('swiper-slide', className, still)}
      variants={{
        hidden: { opacity: 0, transform: `translateY(${index % 2 ? TRAVEL : -TRAVEL}px)` },
        shown: { opacity: 1, transform: 'translateY(0px)', transition: { duration: 1.8, ease: GENTLE, delay: index * 0.12 } },
      }}
    >
      {children}
    </motion.li>
  );
}
