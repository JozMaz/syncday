import { Section } from '@/components/Section';
import { SectionHeading } from '@/components/SectionHeading';
import { audiences, type Audience } from '@/lib/audiences';
import { AudienceCard } from './AudienceCard';

/** The other pages of the set, to round a page off. */
export function AudienceLinks({ current }: { current: Audience }) {
  const others = audiences.filter((audience) => audience.slug !== current.slug);
  return (
    <Section label="Also for" tone="gray" className="py-16 sm:py-20 lg:py-24">
      <SectionHeading eyebrow="Also for" title="Same app, different days." accent={current.theme.accent} />
      <div className="grid gap-5 md:grid-cols-2">
        {others.map((audience, index) => (
          <AudienceCard key={audience.slug} audience={audience} step={index} />
        ))}
      </div>
    </Section>
  );
}
