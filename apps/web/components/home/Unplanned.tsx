import { Reveal } from '@/components/Reveal';
import { blockFills, type BlockColor } from '@/components/TimeBlock';
import { cn } from '@/lib/cn';

const uses: { time: string; title: string; body: string; color: BlockColor }[] = [
  { time: '07:30', title: 'A film shoot', body: 'Call times for the crew, and a checklist for every scene.', color: 'peach' },
  { time: '10:00', title: 'A wedding week', body: "Fittings, rehearsals and who's collecting whom from the station.", color: 'rose' },
  { time: '12:30', title: 'A shared flat', body: "Bins, rent day and whose turn it is to cook.", color: 'mint' },
  { time: '15:00', title: 'A study group', body: 'Sessions in the calendar, and a focus timer to keep to them.', color: 'sky' },
  { time: '18:00', title: 'A band', body: 'Rehearsals, gigs and who can actually make the Friday slot.', color: 'lavender' },
  { time: '20:30', title: 'A festival crew', body: 'Volunteer shifts by name, and late news sent to everyone at once.', color: 'aqua' },
];

/** A timetable of the less obvious uses, read like one very busy day. */
export function Unplanned() {
  return (
    <div className="mt-20 sm:mt-28">
      <Reveal as="header" className="mb-8 sm:mb-10">
        <h3 className="text-[clamp(28px,3.4vw,40px)] leading-[1.08] font-bold tracking-[-0.03em]">And plenty we didn&apos;t plan for.</h3>
        <p className="mt-3 max-w-[34em] text-[18px] text-ink-2">Anything with people, times and a list of things to do will fit.</p>
      </Reveal>
      <ul className="border-t border-line">
        {uses.map((use, index) => (
          <Reveal
            as="li"
            key={use.title}
            step={index % 3}
            className="grid grid-cols-[auto_1fr] items-baseline gap-x-5 gap-y-1 border-b border-line py-5 sm:grid-cols-[86px_minmax(180px,260px)_1fr] sm:gap-x-8 sm:py-6"
          >
            <time className={cn('rounded-lg px-2.5 py-1 font-mono text-[13px] font-medium text-ink/70', blockFills[use.color])}>{use.time}</time>
            <strong className="text-[19px] tracking-tight sm:text-[22px]">{use.title}</strong>
            <p className="col-span-2 text-ink-2 sm:col-span-1">{use.body}</p>
          </Reveal>
        ))}
      </ul>
    </div>
  );
}
