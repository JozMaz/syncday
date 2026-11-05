import { FeatureGrid } from '@/components/FeatureGrid';
import { Section } from '@/components/Section';
import { SectionHeading } from '@/components/SectionHeading';
import type { Audience } from '@/lib/audiences';

export function AudienceIdeas({ audience }: { audience: Audience }) {
  return (
    <Section label="More ideas" className="pt-0 sm:pt-0 lg:pt-0">
      <SectionHeading eyebrow="More ideas" title={audience.ideas.title} accent={audience.theme.accent} />
      <FeatureGrid items={audience.ideas.items} />
    </Section>
  );
}
