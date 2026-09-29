import { useEffect, useState } from 'react';

/** Re-renders every second while `running`, for a countdown on screen. */
export function useClock(running: boolean): number {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);

  return now;
}
