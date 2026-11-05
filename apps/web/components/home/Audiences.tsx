import { AudienceCard } from '@/components/audience/AudienceCard';
import { Section } from '@/components/Section';
import { SectionHeading } from '@/components/SectionHeading';
import { audiences } from '@/lib/audiences';
import { Unplanned } from './Unplanned';

export function Audiences() {
  return (
    <Section id="for" className="scroll-mt-16">
      <SectionHeading
        eyebrow="Who it's for"
        title="One app. Very different days."
        lead="A class, a bakery and a running club have little in common, until someone asks what's happening on Saturday. Here's how each of them could run on Syncday."
      />
      <div className="grid gap-5 lg:grid-cols-3">
        {audiences.map((audience, index) => (
          <AudienceCard key={audience.slug} audience={audience} step={index} />
        ))}
      </div>
      <Unplanned />
    </Section>
  );
}
