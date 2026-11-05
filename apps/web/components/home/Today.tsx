import { PhoneShot } from '@/components/PhoneFrame';
import { ProTag } from '@/components/ProTag';
import { Section } from '@/components/Section';
import { SectionHeading } from '@/components/SectionHeading';
import { today } from '@/lib/content';
import { SlidingCard, SlidingRow } from './SlidingRow';

/**
 * Every screen at once, each phone whole, in a staggered row that fits the
 * container, fading in as they slide from above and below, not far enough to
 * reach the heading, then drifting, each out of step. Below `lg` the row holds
 * still and becomes a strip to drag, with 1.4 slides in view on a phone, 2.2 and
 * 3.2 as the screen grows: `--slide` takes the gutter and the gaps off the width.
 */
export function Today() {
  return (
    <Section id="day" className="scroll-mt-20 pt-6 sm:scroll-mt-16 sm:pt-10 lg:scroll-mt-12 lg:pt-14">
      <SectionHeading wide eyebrow="Your day" title="Everything about today, on one screen." />
      <SlidingRow>
        {today.map((feature, index) => (
          <SlidingCard key={feature.title} index={index} className="w-(--slide) shrink-0 [--slide:calc((100vw_-_40px)_/_1.4)] max-lg:not-last:mr-5 sm:[--slide:calc((100vw_-_72px)_/_2.2)] md:[--slide:calc((100vw_-_92px)_/_3.2)] lg:w-auto lg:even:mt-12">
            <div className="lg:animate-drift" style={{ animationDelay: `${index * -1.4}s` }}>
              <PhoneShot src={feature.image} alt={feature.alt} className="[--w:var(--slide)] lg:[--w:calc((min(100vw,1180px)_-_160px)_/_5)]" />
            </div>
            <h3 className="mt-6 text-[19px] leading-snug font-bold tracking-tight lg:mt-10">{feature.title}</h3>
            <p className="mt-1.5 text-[15px] text-ink-2">
              {feature.body}
              {feature.pro && <ProTag />}
            </p>
          </SlidingCard>
        ))}
      </SlidingRow>
    </Section>
  );
}
