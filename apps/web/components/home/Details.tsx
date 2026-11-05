import { FeatureGrid } from '@/components/FeatureGrid';
import { Section } from '@/components/Section';
import { SectionHeading } from '@/components/SectionHeading';
import { details } from '@/lib/content';

export function Details() {
  return (
    <Section label="And the rest" className="pt-6 sm:pt-10 lg:pt-16">
      <SectionHeading eyebrow="And the rest" title="Small things, done properly." />
      <FeatureGrid items={details} />
    </Section>
  );
}
