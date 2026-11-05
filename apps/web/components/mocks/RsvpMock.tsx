import { WidgetCaption, WidgetCard } from '@/components/widgets/WidgetCard';
import { Face } from './Face';

export interface RsvpData {
  title: string;
  when: string;
  going: number;
  maybe: number;
  no: number;
  faces: string[];
}

/** An event's Who is coming section: three answers, counted, and who gave them. */
export function RsvpMock({ title, when, going, maybe, no, faces }: RsvpData) {
  const answers = [
    { label: 'Going', count: going, className: 'bg-[#d9f5e3] text-[#1b7f47]' },
    { label: 'Maybe', count: maybe, className: 'bg-[#fdeecd] text-[#99620a]' },
    { label: 'Not going', count: no, className: 'bg-[#fde2df] text-[#b93a2e]' },
  ];
  return (
    <WidgetCard>
      <WidgetCaption>WHO IS COMING</WidgetCaption>
      <div className="mt-1 text-[17px] leading-tight font-bold tracking-tight">{title}</div>
      <div className="mt-0.5 text-xs text-ink-3 tabular-nums">{when}</div>
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {answers.map((answer) => (
          <div key={answer.label} className={`rounded-xl px-2 py-1.5 text-center ${answer.className}`}>
            <strong className="block text-lg leading-tight tabular-nums">{answer.count}</strong>
            <span className="block text-[11px] font-semibold whitespace-nowrap">{answer.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center">
        {faces.map((name) => (
          <Face key={name} name={name} className="-mr-1.5 ring-2 ring-white" />
        ))}
        <span className="ml-3 text-xs text-ink-3">+{going - faces.length} more going</span>
      </div>
    </WidgetCard>
  );
}
