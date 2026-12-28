'use client';

import { useEffect, useRef, useState } from 'react';

const DURATION = 800;

/** Glides from the last value shown to the new one; at once for anyone who asked for less motion. */
export function useCountUp(target: number): number {
  const [shown, setShown] = useState(0);
  const current = useRef(0);

  useEffect(() => {
    const from = current.current;
    if (from === target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      current.current = target;
      setShown(target);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (time: number) => {
      const progress = Math.min(1, (time - start) / DURATION);
      const value = from + (target - from) * (1 - (1 - progress) ** 3);
      current.current = value;
      setShown(value);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return shown;
}
