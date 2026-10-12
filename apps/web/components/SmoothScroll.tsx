'use client';

import { ReactLenis } from 'lenis/react';
import { MotionConfig } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';

/**
 * Lenis evens out wheel scrolling, so the scroll-driven motion moves in one
 * glide rather than in the wheel's notches; touch and trackpads keep their
 * own native feel. Off, with the rest of the motion, for reduced motion.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const [reduced, setReduced] = useState(true);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      {reduced ? children : <ReactLenis root options={{ lerp: 0.12, smoothWheel: true }}>{children}</ReactLenis>}
    </MotionConfig>
  );
}
