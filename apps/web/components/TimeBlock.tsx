import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';

export type BlockColor = 'lavender' | 'peach' | 'sky' | 'aqua' | 'mint' | 'rose';

export const blockFills: Record<BlockColor, string> = {
  lavender: 'bg-lavender',
  peach: 'bg-peach',
  sky: 'bg-sky',
  aqua: 'bg-aqua',
  mint: 'bg-mint',
  rose: 'bg-rose',
};

/** A block of time as the app draws it: a soft pastel card, with a label if it has one. */
export function TimeBlock({
  color,
  label,
  time,
  align = 'left',
  className,
  style,
}: {
  color: BlockColor;
  label?: string;
  time?: string;
  align?: 'left' | 'right';
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={cn(
        'absolute rounded-2xl px-3.5 py-2.5 text-[13px] leading-tight font-semibold text-ink/75',
        blockFills[color],
        align === 'right' && 'text-right',
        className,
      )}
      style={style}
    >
      {label}
      {time && <span className="mt-0.5 block font-mono text-[11px] font-medium text-ink/50">{time}</span>}
    </div>
  );
}
