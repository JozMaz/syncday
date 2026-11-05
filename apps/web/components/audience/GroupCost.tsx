import { Reveal } from '@/components/Reveal';
import { Section } from '@/components/Section';
import { SectionHeading } from '@/components/SectionHeading';
import { plans } from '@/lib/content';
import { numericPrice } from '@/lib/price';
import { SeatDots } from './SeatDots';

const SEATS = 50;

const team = plans.prices.team.year;
const pro = plans.prices.pro.year;
const perPerson = Math.round(numericPrice(team.amount) / 12 / SEATS);

const tiers = [
  { name: 'Team', amount: team.amount, note: `Up to ${SEATS} people in each group. In a full group, about ${perPerson} Kč a person a month.` },
  { name: 'Pro', amount: pro.amount, note: 'Up to 8 people in each group.' },
];

export function GroupCost() {
  return (
    <Section label="What it costs" tone="night">
      <div className="relative grid items-center gap-14 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <SectionHeading
            tone="dark"
            eyebrow="What it costs"
            title="One person pays. Everyone gets it."
            lead="Joining a group is free. Whoever runs it subscribes once, for as many groups as they like, and everyone inside gets who's coming, announcements and team availability."
          />
          <dl className="-mt-2 divide-y divide-white/12 border-y border-white/12 sm:-mt-4">
            {tiers.map((tier, index) => (
              <Reveal key={tier.name} step={index + 1} className="grid gap-x-6 gap-y-1 py-5 sm:grid-cols-[150px_1fr]">
                <dt className="font-semibold text-white">
                  {tier.name}
                  <span className="mt-0.5 block text-[15px] font-normal text-[#b4b6c2]">{tier.amount} a year</span>
                </dt>
                <dd className="text-[#b4b6c2]">{tier.note}</dd>
              </Reveal>
            ))}
          </dl>
          <Reveal as="p" step={3} className="mt-6 text-[15px] text-[#a3a5b1]">
            A group of three stays free for good.{' '}
            <a href="/#pricing" className="text-[#8fb6ff] hover:underline">
              Compare all plans
            </a>
          </Reveal>
        </div>
        <Reveal className="justify-self-center">
          <SeatDots seats={SEATS} />
          <p className="mt-6 text-[15px] text-[#b4b6c2]">One owner subscribes. The other {SEATS - 1} join free.</p>
        </Reveal>
      </div>
    </Section>
  );
}
