import { WidgetCaption, WidgetCard } from '@/components/widgets/WidgetCard';
import { cn } from '@/lib/cn';

export interface ChecklistData {
  title: string;
  when: string;
  note: string;
  items: { text: string; done?: boolean }[];
}

/** An event's brief and checklist, as they read on its detail screen. */
export function ChecklistMock({ title, when, note, items }: ChecklistData) {
  return (
    <WidgetCard>
      <div className="text-[17px] leading-tight font-bold tracking-tight">{title}</div>
      <div className="mt-0.5 text-xs text-ink-3 tabular-nums">{when}</div>
      <p className="mt-2.5 text-[13px] leading-snug text-ink-2">{note}</p>
      <div className="mt-3 border-t border-line pt-2.5">
        <WidgetCaption>CHECKLIST</WidgetCaption>
        <ul className="mt-1.5 space-y-1.5">
          {items.map((item) => (
            <li key={item.text} className="flex items-center gap-2 text-[13px] font-medium">
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-[18px] shrink-0 place-items-center rounded-full border-[1.5px]',
                  item.done ? 'border-brand bg-brand' : 'border-ink/20',
                )}
              >
                {item.done && <span className="mb-px h-[5px] w-[9px] -rotate-45 border-b-[1.5px] border-l-[1.5px] border-white" />}
              </span>
              <span className={cn(item.done && 'text-ink-3 line-through')}>{item.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </WidgetCard>
  );
}
