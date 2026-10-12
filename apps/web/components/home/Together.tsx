import type { CSSProperties } from 'react';
import { PhoneShot } from '@/components/PhoneFrame';
import { ProTag } from '@/components/ProTag';
import { Reveal } from '@/components/Reveal';
import { Section } from '@/components/Section';
import { SectionHeading } from '@/components/SectionHeading';
import { groupKinds } from '@/lib/content';

export function Together() {
  return (
    <Section id="together" tone="gray">
      <SectionHeading
        eyebrow="Together"
        title="Plan with the people in your day."
        lead="Start a group for your family, your team or your club. Its plans sit next to everyone's own, and private plans stay private: at most, a team sees that you're busy, never what you're doing."
      />

      <div className="grid items-center gap-14 lg:grid-cols-2">
        <div className="grid gap-3.5">
          {groupKinds.map((kind, index) => (
            <Reveal
              as="article"
              key={kind.name}
              step={index}
              className="relative overflow-hidden rounded-[22px] bg-paper py-6 pr-6 pl-[30px]"
              style={{ '--accent': kind.accent } as CSSProperties}
            >
              <span className="absolute inset-y-[22px] left-0 w-[5px] rounded-r-[5px] bg-(--accent)" />
              <h3 className="text-[22px] font-bold tracking-[-0.02em]">{kind.name}</h3>
              <ul className="mt-2.5 space-y-1">
                {kind.points.map((point) => (
                  <li key={point.text} className="relative pl-[18px] text-ink-2">
                    <span className="absolute top-[0.62em] left-0 h-1 w-2 rounded-xs bg-(--accent) opacity-60" />
                    {point.text}
                    {point.pro && <ProTag />}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>

        <Reveal className="relative mx-auto h-[520px] w-full max-w-[520px] sm:h-[640px] lg:h-[700px]">
          <PhoneShot
            src="/img/group.webp"
            alt="The Morgan family group: who is in it, what each person may do, and today's school run and pick-up."
            className="absolute top-0 left-[4%] z-[1] -rotate-[4deg] [--w:210px] sm:[--w:270px] lg:[--w:300px]"
          />
          <PhoneShot
            src="/img/rsvp.webp"
            alt="An event's Who is coming section, with Going, Maybe and Not going."
            className="absolute top-[70px] right-[2%] z-[2] rotate-[4deg] [--w:210px] sm:[--w:270px] lg:[--w:300px]"
          />
        </Reveal>
      </div>

      <Reveal as="p" className="mt-9 text-[15px] text-ink-3">
        You choose who can add events: everyone, chosen people, or only you. Invite anyone with a link.
      </Reveal>
    </Section>
  );
}
