'use client';

import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef, type CSSProperties, type ReactNode } from 'react';

/**
 * Drifts against the scroll, `speed` times its travel through the screen, so
 * floating pieces sit at a different depth from the page. Motion runs it on
 * the browser's scroll timeline where it can.
 */
export function Parallax({
  speed,
  className,
  style,
  children,
}: {
  speed: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const travel = speed * 600;
  const y = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [-travel, travel]);
  return (
    <motion.div ref={ref} className={className} style={{ ...style, y }}>
      {children}
    </motion.div>
  );
}
