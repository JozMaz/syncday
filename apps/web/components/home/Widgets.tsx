import { Reveal } from '@/components/Reveal';
import { Section } from '@/components/Section';
import { SectionHeading } from '@/components/SectionHeading';
import { DayWidget } from '@/components/widgets/DayWidget';
import { HabitsWidget } from '@/components/widgets/HabitsWidget';

export function Widgets() {
  return (
    <Section id="widgets">
      <SectionHeading
        align="center"
        eyebrow="Widgets"
        title="Your day, at a glance."
        lead="Home Screen widgets show what's on now and what comes next. The Habits widget keeps water and daily goals in sight."
      />
      <Reveal
        aria-label="Syncday widgets on a Home Screen"
        className="mx-auto grid max-w-[980px] auto-rows-[150px] grid-cols-[repeat(2,minmax(0,150px))] justify-center gap-4 rounded-[40px] bg-[radial-gradient(70%_90%_at_10%_0%,#ffd9c4_0%,transparent_60%),radial-gradient(70%_90%_at_100%_100%,#c9dcff_0%,transparent_60%),linear-gradient(135deg,#fff1e6,#eaf0ff)] px-4 py-8 sm:auto-rows-[170px] sm:grid-cols-[repeat(2,170px)] sm:gap-[26px] sm:px-6 sm:py-14 lg:grid-cols-[repeat(4,170px)] lg:py-[70px]"
      >
        <DayWidget size="small" />
        <HabitsWidget size="small" />
        <DayWidget size="large" className="lg:col-start-3 lg:row-start-1" />
        <HabitsWidget size="medium" className="lg:col-start-1 lg:row-start-2" />
      </Reveal>
      <Reveal as="p" className="mx-auto mt-7 max-w-[640px] text-center text-[15px] text-ink-3">
        Small, medium and large on the Home Screen, plus Lock Screen widgets for the plan that&apos;s on now.
      </Reveal>
    </Section>
  );
}
