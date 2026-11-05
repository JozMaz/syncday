import { Audiences } from '@/components/home/Audiences';
import { Closing } from '@/components/home/Closing';
import { Details } from '@/components/home/Details';
import { Facts } from '@/components/home/Facts';
import { Faq } from '@/components/home/Faq';
import { Focus } from '@/components/home/Focus';
import { Hero } from '@/components/home/Hero';
import { Pricing } from '@/components/home/Pricing';
import { Today } from '@/components/home/Today';
import { Together } from '@/components/home/Together';
import { Widgets } from '@/components/home/Widgets';
import { StructuredData } from '@/components/StructuredData';
import { preload } from 'react-dom';

export default function Home() {
  preload('/img/today.webp', { as: 'image', fetchPriority: 'high' });
  return (
    <>
      <StructuredData />
      <Hero />
      <Facts />
      <Today />
      <Together />
      <Audiences />
      <Focus />
      <Widgets />
      <Details />
      <Pricing />
      <Faq />
      <Closing />
    </>
  );
}
