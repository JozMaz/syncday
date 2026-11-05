import { WidgetCaption, WidgetCard } from '@/components/widgets/WidgetCard';

const START = 8;
const END = 18;
const ticks = [8, 11, 14, 17];

const at = (hour: number) => `${((hour - START) / (END - START)) * 100}%`;
const span = (from: number, to: number) => `${((to - from) / (END - START)) * 100}%`;

export interface AvailabilityData {
  tint: string;
  members: { name: string; busy: { from: number; to: number; own?: boolean }[] }[];
  free: { from: number; to: number; label: string };
}

/** Team availability: one bar per person, group plans in colour, private time in grey. */
export function AvailabilityMock({ tint, members, free }: AvailabilityData) {
  return (
    <WidgetCard>
      <WidgetCaption>FIND A TIME</WidgetCaption>
      <div className="mt-2 grid grid-cols-[46px_1fr] gap-x-2 gap-y-1.5">
        <div />
        <div className="relative h-3.5 font-mono text-[10px] text-ink-3" aria-hidden="true">
          {ticks.map((hour) => (
            <span key={hour} className="absolute" style={{ left: at(hour) }}>
              {String(hour).padStart(2, '0')}
            </span>
          ))}
        </div>
        {members.map((member) => (
          <div key={member.name} className="contents">
            <span className="self-center truncate text-xs font-medium">{member.name}</span>
            <div className="relative h-[22px] overflow-hidden rounded-md bg-paper-2">
              <span
                className="absolute inset-y-0 border-x-[1.5px] border-brand/60 bg-brand/15"
                style={{ left: at(free.from), width: span(free.from, free.to) }}
              />
              {member.busy.map((block) => (
                <span
                  key={block.from}
                  className="absolute inset-y-[3px] rounded-[4px]"
                  style={{
                    left: at(block.from),
                    width: span(block.from, block.to),
                    background: block.own ? 'rgb(138 140 150 / 0.45)' : tint,
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 rounded-[10px] bg-brand-soft px-3 py-2 text-sm font-semibold text-brand tabular-nums">{free.label}</div>
    </WidgetCard>
  );
}
