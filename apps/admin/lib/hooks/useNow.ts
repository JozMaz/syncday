'use client';

import { useEffect, useState } from 'react';

/** The current time, ticking on its own so "před 3 min" does not go stale on screen. */
export function useNow(every = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(timer);
  }, [every]);
  return now;
}
