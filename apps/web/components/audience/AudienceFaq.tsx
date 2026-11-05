import { Accordion } from '@/components/Accordion';
import { Section } from '@/components/Section';
import { SectionHeading } from '@/components/SectionHeading';
import type { Audience } from '@/lib/audiences';

export function AudienceFaq({ audience }: { audience: Audience }) {
  return (
    <Section label="Good to know" className="pb-10 sm:pb-16 lg:pb-20">
      <SectionHeading align="center" title="Good to know" />
      <Accordion items={audience.faqs} />
    </Section>
  );
}
