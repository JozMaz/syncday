import { useId } from 'react';
import { smoothPath } from './smooth';

/** A small trend line with a fading fill, no axes: the shape is the point. */
export function Sparkline({ values, className = '' }: { values: number[]; className?: string }) {
  const id = useId();
  if (values.length < 2) return null;

  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const points = values.map((value, index) => [(index / (values.length - 1)) * 100, 34 - ((value - min) / span) * 30] as const);
  const line = smoothPath(points);

  return (
    <svg aria-hidden="true" viewBox="0 0 100 36" preserveAspectRatio="none" className={`h-10 w-full overflow-visible ${className}`}>
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-line`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#6b95ff" />
          <stop offset="100%" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      <path d={`${line} L100,36 L0,36 Z`} fill={`url(#${id}-fill)`} />
      <path d={line} fill="none" stroke={`url(#${id}-line)`} strokeWidth={2} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
