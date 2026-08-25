import { deviceTimeZone, minuteOfDayIn, todayIn, type Moment } from '@scheduler/core';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

const TICK_MS = 30_000;

function currentMoment(timeZone: string): Moment {
  const now = new Date();
  return { date: todayIn(timeZone, now), minute: minuteOfDayIn(timeZone, now) };
}

/**
 * Ticks per half-minute rather than per second; the UI only ever shows
 * minute-level values, so anything faster is wasted renders.
 */
export function useNow(timeZone: string = deviceTimeZone()): Moment {
  const [moment, setMoment] = useState(() => currentMoment(timeZone));

  useEffect(() => {
    const update = () => setMoment(currentMoment(timeZone));
    update();

    const interval = setInterval(update, TICK_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [timeZone]);

  return moment;
}
