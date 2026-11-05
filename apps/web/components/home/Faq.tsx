import { Accordion } from '@/components/Accordion';
import { Section } from '@/components/Section';
import { SectionHeading } from '@/components/SectionHeading';
import { faqs } from '@/lib/content';

export function Faq() {
  return (
    <Section label="Questions" className="pb-10 sm:pb-16 lg:pb-20">
      <SectionHeading align="center" title="Questions" />
      <Accordion items={faqs} />
    </Section>
  );
}
