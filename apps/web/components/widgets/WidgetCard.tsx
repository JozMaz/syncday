import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type WidgetSize = 'small' | 'medium' | 'large';

const spans: Record<WidgetSize, string> = {
  small: '',
  medium: 'col-span-2',
  large: 'col-span-2 row-span-2',
};

/** The white rounded tile every Home Screen widget sits on. */
export function WidgetCard({ size = 'small', className, children }: { size?: WidgetSize; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'flex flex-col rounded-[22px] bg-white p-3.5 shadow-[0_1px_2px_rgb(16_24_40/0.05),0_18px_40px_-22px_rgb(16_24_40/0.35)] sm:rounded-3xl sm:p-4',
        spans[size],
        className,
      )}
    >
      {children}
    </div>
  );
}

/** The small grey label widgets put above a block, such as NOW or NEXT. */
export function WidgetCaption({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-[5px] text-[11px] font-semibold text-ink-3">{children}</div>;
}
