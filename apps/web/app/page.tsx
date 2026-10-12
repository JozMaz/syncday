import { Closing } from '@/components/home/Closing';
import { Details } from '@/components/home/Details';
import { Facts } from '@/components/home/Facts';
import { Faq } from '@/components/home/Faq';
import { Focus } from '@/components/home/Focus';
import { Hero } from '@/components/home/Hero';
import { Pricing } from '@/components/home/Pricing';
import { Story } from '@/components/home/Story';
import { Together } from '@/components/home/Together';
import { Widgets } from '@/components/home/Widgets';
import { Section } from '@/components/Section';
import { SectionHeading } from '@/components/SectionHeading';
import { StructuredData } from '@/components/StructuredData';
import { story } from '@/lib/content';
import { preload } from 'react-dom';

export default function Home() {
  preload('/img/today.webp', { as: 'image', fetchPriority: 'high' });
  return (
    <>
      <StructuredData />
      <Hero />
      <Facts />
      <Section id="day" className="scroll-mt-20 pt-6 sm:scroll-mt-16 sm:pt-10 lg:scroll-mt-12 lg:pt-14">
        <SectionHeading eyebrow="Your day" title="Everything about today, on one screen." />
        <Story steps={story} />
      </Section>
      <Together />
      <Focus />
      <Widgets />
      <Details />
      <Pricing />
      <Faq />
      <Closing />
    </>
  );
}
