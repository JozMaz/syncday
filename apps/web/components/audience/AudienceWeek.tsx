import { Mock } from '@/components/mocks/Mock';
import { ProTag } from '@/components/ProTag';
import { Reveal } from '@/components/Reveal';
import { Section } from '@/components/Section';
import { SectionHeading } from '@/components/SectionHeading';
import { blockFills } from '@/components/TimeBlock';
import type { Audience, Moment } from '@/lib/audiences';
import { cn } from '@/lib/cn';
import { DayRail } from './DayRail';

export function AudienceWeek({ audience }: { audience: Audience }) {
  const { week, theme } = audience;
  return (
    <Section id="example" tone="gray" className="scroll-mt-16">
      <SectionHeading eyebrow={week.eyebrow} title={week.title} lead={week.lead} accent={theme.accent} />
      <DayRail accent={theme.accent}>
        <ol className="space-y-16 sm:space-y-24 lg:space-y-28">
          {week.moments.map((moment) => (
            <MomentRow key={moment.when} moment={moment} />
          ))}
        </ol>
      </DayRail>
    </Section>
  );
}

function MomentRow({ moment }: { moment: Moment }) {
  return (
    <Reveal
      as="li"
      className="grid gap-x-12 gap-y-7 pl-7 lg:grid-cols-[108px_minmax(0,1fr)_minmax(0,380px)] lg:items-start lg:gap-x-14 lg:pl-0"
    >
      <time
        className={cn(
          'w-fit self-start rounded-lg px-2.5 py-1 font-mono text-[13px] font-medium whitespace-nowrap text-ink/70 lg:mt-1.5',
          blockFills[moment.color],
        )}
      >
        {moment.when}
      </time>
      <div className="lg:pl-2">
        <h3 className="text-[clamp(24px,2.4vw,30px)] leading-[1.12] font-bold tracking-[-0.02em]">{moment.title}</h3>
        <p className="mt-3 max-w-[30em] text-[18px] text-ink-2">
          {moment.body}
          {moment.pro && <ProTag />}
        </p>
      </div>
      <div className="max-w-[380px]">
        <Mock data={moment.mock} />
      </div>
    </Reveal>
  );
}
