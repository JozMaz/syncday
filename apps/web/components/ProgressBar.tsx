import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';

/** A thin bar, as in the app's widgets; it fills when its section scrolls in. */
export function ProgressBar({
  value,
  tint,
  className,
  trackClassName = 'bg-ink/10',
}: {
  value: number;
  tint: string;
  className?: string;
  trackClassName?: string;
}) {
  const fill = `${Math.round(Math.min(Math.max(value, 0), 1) * 1000) / 10}%`;
  return (
    <div className={cn('h-[5px] overflow-hidden rounded-full', trackClassName, className)}>
      <i
        data-fill=""
        className="block h-full rounded-full"
        style={{ width: fill, background: tint, '--fill': fill } as CSSProperties}
      />
    </div>
  );
}
