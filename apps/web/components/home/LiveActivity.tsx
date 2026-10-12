'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@/components/Icon';
import { ProgressBar } from '@/components/ProgressBar';

const ROUND = 25 * 60;
const START = 17 * 60 + 55;

/** The focus session's Lock Screen banner, actually counting down. */
export function LiveActivity() {
  const [left, setLeft] = useState(START);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => setLeft((value) => (value > 0 ? value - 1 : ROUND)), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  return (
    <div className="mt-auto self-stretch rounded-[22px] bg-[#16161c]/80 p-3.5 backdrop-blur-xl">
      <div className="flex items-center gap-2.5">
        <Icon name="timer" className="size-[22px] shrink-0 text-[#8f86ff]" />
        <div>
          <small className="block text-[11px] font-semibold tracking-wide text-white/55">FOCUS · 2 OF 4</small>
          <strong className="block text-[17px]">Deep work</strong>
        </div>
        <time className="ml-auto text-[28px] font-semibold text-[#8f86ff] tabular-nums">{clock}</time>
      </div>
      <ProgressBar value={(ROUND - left) / ROUND} tint="#8f86ff" live trackClassName="bg-white/15" className="mt-2.5" />
    </div>
  );
}
