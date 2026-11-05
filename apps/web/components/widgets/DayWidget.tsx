import { Icon } from '@/components/Icon';
import { ProgressBar } from '@/components/ProgressBar';
import { day, type DayItem, type DayPlan } from '@/lib/content';
import { cn } from '@/lib/cn';
import { WidgetCaption, WidgetCard, type WidgetSize } from './WidgetCard';

/**
 * The Current activity widget, laid out as the app draws it: what's on now,
 * then next on the bigger sizes, then the rest of the day on the largest.
 */
export function DayWidget({
  size = 'small',
  plan = day,
  className,
}: {
  size?: WidgetSize;
  plan?: DayPlan;
  className?: string;
}) {
  const { now, next, later } = plan;
  return (
    <WidgetCard size={size} className={className}>
      <WidgetCaption>
        <Icon name={now.icon} className="size-[13px]" style={{ color: now.tint }} />
        NOW
      </WidgetCaption>
      <div className={cn('mt-[3px] leading-tight font-bold tracking-tight', size === 'small' ? 'text-[17px]' : 'text-xl')}>{now.title}</div>
      <div className="mt-[3px] mb-1.5 text-xs text-ink-3">{now.left}</div>
      <ProgressBar value={now.progress} tint={now.tint} />
      {size !== 'small' && (
        <div className="mt-3">
          <WidgetCaption>NEXT</WidgetCaption>
          <DayRow item={next} />
        </div>
      )}
      {size === 'large' && (
        <div className="mt-2.5 space-y-2">
          {later.map((item) => (
            <DayRow key={item.title} item={item} />
          ))}
        </div>
      )}
    </WidgetCard>
  );
}

export function DayRow({ item }: { item: DayItem }) {
  return (
    <div className="mt-1 flex items-center gap-1.5 text-xs font-medium">
      <Icon name={item.icon} className="size-[13px] shrink-0" style={{ color: item.tint }} />
      <span className="truncate">{item.title}</span>
      <time className="ml-auto shrink-0 text-[11px] text-ink-3 tabular-nums">{item.range}</time>
    </div>
  );
}
