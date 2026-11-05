import type { CSSProperties } from 'react';
import { TimeBlock, type BlockColor } from './TimeBlock';

export interface PlacedBlock {
  color: BlockColor;
  label: string;
  time: string;
  align: 'left' | 'right';
  style: CSSProperties;
}

/** The day behind a hero phone: dashed hours with plans settling in over them. */
export function HourBlocks({ hours, blocks }: { hours: string[]; blocks: PlacedBlock[] }) {
  return (
    <div className="absolute inset-x-[-24px] inset-y-10 hidden sm:block lg:right-[-40px] lg:left-[-60px]" aria-hidden="true">
      {hours.map((hour, index) => (
        <div key={hour} className="absolute inset-x-0 border-t border-dashed border-ink/10" style={{ top: `${4 + index * 16}%` }}>
          <span className="absolute -top-2.5 left-0 bg-paper pr-2 font-mono text-xs font-medium text-ink-3">{hour}</span>
        </div>
      ))}
      {blocks.map((block, index) => (
        <TimeBlock
          key={block.label}
          color={block.color}
          label={block.label}
          time={block.time}
          align={block.align}
          className="animate-block-in"
          style={{ ...block.style, animationDelay: `${350 + index * 120}ms` }}
        />
      ))}
    </div>
  );
}
