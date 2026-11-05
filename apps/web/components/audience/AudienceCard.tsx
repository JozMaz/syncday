import { Mock } from '@/components/mocks/Mock';
import { Reveal } from '@/components/Reveal';
import type { Audience } from '@/lib/audiences';

/** A whole-card link to one audience's page, with a piece of the app as its picture. */
export function AudienceCard({ audience, step }: { audience: Audience; step: number }) {
  return (
    <Reveal step={step}>
      <a
        href={`/for/${audience.slug}`}
        className="group flex h-full flex-col overflow-hidden rounded-[32px] p-7 sm:p-8"
        style={{ background: audience.theme.wash }}
      >
        <p className="text-[15px] font-semibold" style={{ color: audience.theme.accent }}>
          {audience.name}
        </p>
        <h3 className="mt-3 text-[clamp(28px,2.8vw,34px)] leading-[1.08] font-bold tracking-[-0.025em] text-balance">{audience.title}</h3>
        <p className="mt-3 text-ink-2">{audience.summary}</p>
        <div className="mt-auto pt-8 pb-7 transition-transform duration-500 ease-soft group-hover:-translate-y-1.5" aria-hidden="true">
          <Mock data={audience.hero.teaser} />
        </div>
        <span className="font-semibold">
          Read more{' '}
          <span className="inline-block transition-transform duration-300 ease-soft group-hover:translate-x-[3px]">→</span>
        </span>
      </a>
    </Reveal>
  );
}
