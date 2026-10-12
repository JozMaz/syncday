import { ProTag } from '@/components/ProTag';
import { Reveal } from '@/components/Reveal';
import { Section } from '@/components/Section';
import { SectionHeading } from '@/components/SectionHeading';
import { LockScreen } from './LockScreen';

const points = [
  {
    title: 'Work in rounds, or in one stretch',
    body: '25 minutes on, 5 off, a longer break every fourth round. Or run straight to the end of the plan.',
  },
  { title: "What's next, above the clock", body: "Lock Screen widgets show the plan that's on now, or the next one." },
];

export function Focus() {
  return (
    <Section id="focus" tone="night">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_75%_45%,rgb(84_92_255/0.18),transparent_70%)]"
      />
      <div className="relative grid items-center gap-16 lg:grid-cols-2">
        <div>
          <SectionHeading
            tone="dark"
            eyebrow="Focus"
            title="The timer lives on your Lock Screen."
            lead={
              <>
                Start a focus session from any plan. Rounds and breaks count down on the Lock Screen and in the Dynamic Island, so the
                phone can stay face down.
                <ProTag tone="dark" />
              </>
            }
          />
          <div className="-mt-4 grid gap-6 sm:-mt-6">
            {points.map((point, index) => (
              <Reveal key={point.title} step={index + 1}>
                <h3 className="text-[19px] font-bold tracking-tight text-white">{point.title}</h3>
                <p className="mt-1 text-[#b4b6c2]">{point.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
        <Reveal className="flex justify-center">
          <LockScreen />
        </Reveal>
      </div>
    </Section>
  );
}
