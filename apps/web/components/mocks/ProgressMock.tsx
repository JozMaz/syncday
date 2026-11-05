import { ProgressBar } from '@/components/ProgressBar';
import { WidgetCaption, WidgetCard } from '@/components/widgets/WidgetCard';
import { Face } from './Face';

export interface ProgressData {
  group: string;
  tint: string;
  people: { name: string; done: number; planned: number }[];
}

/** Team progress in Insights: how much of what the group planned each person got through. */
export function ProgressMock({ group, tint, people }: ProgressData) {
  return (
    <WidgetCard>
      <WidgetCaption>TEAM PROGRESS · {group.toUpperCase()}</WidgetCaption>
      <ul className="mt-2.5 space-y-2.5">
        {people.map((person) => (
          <li key={person.name} className="flex items-center gap-2.5">
            <Face name={person.name} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2 text-[13px] font-medium">
                <span className="truncate">{person.name}</span>
                <span className="shrink-0 text-xs text-ink-3 tabular-nums">
                  {person.done} of {person.planned}
                </span>
              </div>
              <ProgressBar value={person.done / person.planned} tint={tint} className="mt-1" />
            </div>
          </li>
        ))}
      </ul>
    </WidgetCard>
  );
}
