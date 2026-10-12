import { ProTag } from '@/components/ProTag';
import { Reveal } from '@/components/Reveal';
import { Section } from '@/components/Section';
import { SectionHeading } from '@/components/SectionHeading';
import { details } from '@/lib/content';
import { cn } from '@/lib/cn';

const chips = {
  lavender: 'bg-lavender',
  peach: 'bg-peach',
  sky: 'bg-sky',
  aqua: 'bg-aqua',
  mint: 'bg-mint',
  rose: 'bg-rose',
};

export function Details() {
  return (
    <Section label="And the rest" className="pt-6 sm:pt-10 lg:pt-16">
      <SectionHeading eyebrow="And the rest" title="Small things, done properly." />
      <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {details.map((detail, index) => (
          <Reveal as="article" key={detail.title} step={index % 3}>
            <span className={cn('mb-[18px] block h-2.5 w-7 rounded', chips[detail.color])} />
            <h3 className="text-xl font-bold tracking-[-0.015em]">
              {detail.title}
              {detail.pro && <ProTag />}
            </h3>
            <p className="mt-2 text-ink-2">{detail.body}</p>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
