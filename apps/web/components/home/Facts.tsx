import { Container } from '@/components/Container';
import { Reveal } from '@/components/Reveal';

const facts = [
  { title: 'One person, or twenty-five.', body: 'Plan just for you, or share the day with a whole group.' },
  { title: 'Not only in the app.', body: 'Widgets, the Lock Screen and the Dynamic Island.' },
  { title: 'No ads. No tracking.', body: 'Your plans are yours, and stay that way.' },
];

export function Facts() {
  return (
    <section aria-label="In short" className="pb-16 sm:pb-24 lg:pb-32">
      <Container className="grid border-t border-line sm:grid-cols-3">
        {facts.map((fact, index) => (
          <Reveal
            as="p"
            key={fact.title}
            step={index}
            className="pt-6 text-ink-2 sm:pr-7 sm:[&:not(:first-child)]:border-l sm:[&:not(:first-child)]:border-line sm:[&:not(:first-child)]:pl-7"
          >
            <strong className="block text-[19px] tracking-tight text-ink">{fact.title}</strong>
            {fact.body}
          </Reveal>
        ))}
      </Container>
    </section>
  );
}
