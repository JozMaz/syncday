'use client';

import { useState } from 'react';
import { Reveal } from '@/components/Reveal';
import { Section } from '@/components/Section';
import { SectionHeading } from '@/components/SectionHeading';
import { plans } from '@/lib/content';
import { cn } from '@/lib/cn';

type Billing = keyof typeof plans.prices.pro;

export function Pricing() {
  const [billing, setBilling] = useState<Billing>('year');

  return (
    <Section id="pricing" tone="gray">
      <SectionHeading align="center" eyebrow="Pricing" title="Free to start. Pro when you want more." />

      <Reveal className="-mt-6 mb-10 flex justify-center">
        <div role="group" aria-label="Billing period" className="inline-flex rounded-full bg-ink/6 p-1">
          {(
            [
              ['year', 'Yearly'],
              ['month', 'Monthly'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={billing === value}
              onClick={() => setBilling(value)}
              className={cn(
                'cursor-pointer rounded-full px-[18px] py-2 text-[15px] font-semibold transition duration-300 ease-soft',
                billing === value ? 'bg-white text-ink shadow-[0_1px_3px_rgb(16_24_40/0.12)]' : 'text-ink-2',
              )}
            >
              {label}
              {value === 'year' && <span className="ml-1.5 text-[13px] text-[#1f9d55]">save 30%</span>}
            </button>
          ))}
        </div>
      </Reveal>

      <div className="mx-auto grid max-w-[1180px] gap-5 lg:grid-cols-3">
        <PlanCard name="Free" amount="0 Kč" note="Everything you need to plan your own day." features={plans.free} step={0} />
        <PlanCard name="Pro" {...plans.prices.pro[billing]} features={plans.pro} featured step={1} />
        <PlanCard name="Team" {...plans.prices.team[billing]} features={plans.team} step={2} />
      </div>

      <Reveal as="p" className="mt-9 text-center text-[15px] text-ink-3">
        Prices in Czech crowns; the App Store shows yours in your own currency. A group&apos;s owner pays, and everyone in the group gets
        its Pro features. Pro groups hold up to eight people; Team takes them to fifty.
      </Reveal>
    </Section>
  );
}

function PlanCard({
  name,
  amount,
  per,
  note,
  features,
  featured = false,
  step,
}: {
  name: string;
  amount: string;
  per?: string;
  note: string;
  features: readonly string[];
  featured?: boolean;
  step: number;
}) {
  return (
    <Reveal as="article" step={step} className={cn('rounded-[28px] p-8 sm:p-[34px]', featured ? 'bg-ink text-[#f5f5f7]' : 'bg-paper')}>
      <h3 className={cn('text-[clamp(24px,2.4vw,30px)] font-bold tracking-[-0.02em]', featured ? 'text-white' : 'text-ink')}>{name}</h3>
      <p className="mt-[18px] flex items-baseline gap-2">
        <span className="text-5xl font-bold tracking-[-0.03em]">{amount}</span>
        {per && <span className={featured ? 'text-[#a3a5b1]' : 'text-ink-3'}>{per}</span>}
      </p>
      <p className={cn('mt-1 min-h-[1.6em] text-[15px]', featured ? 'text-[#a3a5b1]' : 'text-ink-3')}>{note}</p>
      <ul className={cn('mt-6 space-y-2.5 border-t pt-[22px]', featured ? 'border-white/12' : 'border-line')}>
        {features.map((feature) => (
          <li key={feature} className={cn('relative pl-[26px]', featured ? 'text-[#d5d6dd]' : 'text-ink-2')}>
            <span
              aria-hidden="true"
              className={cn(
                'absolute top-[0.45em] left-0.5 h-1.5 w-[11px] -rotate-45 border-b-2 border-l-2',
                featured ? 'border-[#8fb6ff]' : 'border-brand',
              )}
            />
            {feature}
          </li>
        ))}
      </ul>
    </Reveal>
  );
}
