'use client';

import { motion, type HTMLMotionProps, type Variants } from 'motion/react';
import type { ReactNode } from 'react';

type Tag = 'div' | 'p' | 'article' | 'header' | 'figure' | 'li';

export const ease = [0.2, 0.7, 0.2, 1] as const;

const variants: Variants = {
  hidden: { opacity: 0, y: 28 },
  shown: { opacity: 1, y: 0 },
};

/**
 * Fades and rises into place the first time it scrolls into view. `step`
 * staggers siblings. Children with their own `hidden` and `shown` variants,
 * such as progress bars, follow along.
 */
export function Reveal({
  as = 'div',
  step = 0,
  children,
  ...rest
}: { as?: Tag; step?: number; children: ReactNode } & Omit<HTMLMotionProps<'div'>, 'children'>) {
  const Component = motion[as] as typeof motion.div;
  return (
    <Component
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, amount: 0.15 }}
      variants={variants}
      transition={{ duration: 0.8, ease, delay: step * 0.09 }}
      {...rest}
    >
      {children}
    </Component>
  );
}
