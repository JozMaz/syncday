import { WidgetCaption, WidgetCard } from '@/components/widgets/WidgetCard';
import { Face } from './Face';

export interface GoalData {
  title: string;
  target: string;
  tint: string;
  people: { name: string; progress: number }[];
}

const RADIUS = 19;
const LENGTH = 2 * Math.PI * RADIUS;

function Ring({ name, progress, tint }: { name: string; progress: number; tint: string }) {
  return (
    <span className="relative grid size-11 place-items-center">
      <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="22" cy="22" r={RADIUS} fill="none" stroke="rgb(15 16 22 / 0.08)" strokeWidth="3" />
        <circle
          cx="22"
          cy="22"
          r={RADIUS}
          fill="none"
          stroke={tint}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={LENGTH}
          strokeDashoffset={LENGTH * (1 - progress)}
        />
      </svg>
      <Face name={name} className="size-[30px]" />
    </span>
  );
}

/** A shared goal: one ring per person, each logging their own amount. */
export function GoalMock({ title, target, tint, people }: GoalData) {
  return (
    <WidgetCard>
      <WidgetCaption>SHARED GOALS</WidgetCaption>
      <div className="mt-1 text-[17px] leading-tight font-bold tracking-tight">{title}</div>
      <div className="mt-0.5 text-xs text-ink-3">{target}</div>
      <div className="mt-3 flex flex-wrap gap-2.5">
        {people.map((person) => (
          <Ring key={person.name} name={person.name} progress={person.progress} tint={tint} />
        ))}
      </div>
    </WidgetCard>
  );
}
