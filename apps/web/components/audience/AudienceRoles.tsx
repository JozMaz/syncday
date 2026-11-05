import { Reveal } from '@/components/Reveal';
import { Section } from '@/components/Section';
import { SectionHeading } from '@/components/SectionHeading';
import type { Audience } from '@/lib/audiences';

export function AudienceRoles({ audience }: { audience: Audience }) {
  const { roles, theme } = audience;
  return (
    <Section label="Who does what">
      <SectionHeading eyebrow="Who does what" title={roles.title} lead={roles.lead} accent={theme.accent} />
      <div className="grid border-t border-line md:grid-cols-3">
        {roles.people.map((person, index) => (
          <Reveal
            as="article"
            key={person.badge}
            step={index}
            className="border-b border-line py-7 md:border-b-0 md:py-8 md:pr-8 md:[&:not(:first-child)]:border-l md:[&:not(:first-child)]:border-line md:[&:not(:first-child)]:pl-8"
          >
            <p className="text-[13px] font-semibold" style={{ color: theme.accent }}>
              {person.badge}
            </p>
            <h3 className="mt-2 text-[22px] font-bold tracking-[-0.02em]">{person.name}</h3>
            <p className="mt-2 text-ink-2">{person.body}</p>
          </Reveal>
        ))}
      </div>
      <Reveal as="p" className="mt-9 text-[15px] text-ink-3">
        {roles.start}
      </Reveal>
    </Section>
  );
}
