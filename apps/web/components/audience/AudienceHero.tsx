import { Container } from '@/components/Container';
import { LockScreenFrame, NextWidget } from '@/components/LockScreenFrame';
import { Mock } from '@/components/mocks/Mock';
import { Parallax } from '@/components/Parallax';
import { PushCard } from '@/components/PushCard';
import { ScrollLink } from '@/components/ScrollLink';
import { StoreBadge } from '@/components/StoreBadge';
import type { Audience } from '@/lib/audiences';
import { AudienceSwitch } from './AudienceSwitch';

/**
 * Opens centred on the audience's own colour, running up behind the header, with
 * the phone rising out of the bottom edge between two pieces of the app.
 */
export function AudienceHero({ audience }: { audience: Audience }) {
  const { hero, theme, week } = audience;
  const companion = week.moments[0]?.mock;
  return (
    <section className="relative -mt-16 overflow-clip pt-22 sm:pt-24" style={{ background: theme.wash }}>
      <Container className="text-center">
        <AudienceSwitch current={audience.slug} />
        <h1 className="mx-auto mt-6 max-w-[15em] animate-rise text-[clamp(44px,5.8vw,80px)] leading-none font-bold tracking-[-0.04em] text-balance [animation-delay:80ms]">
          {audience.title}
        </h1>
        <p className="mx-auto mt-5 max-w-[42em] animate-rise text-[clamp(18px,1.4vw,20px)] leading-normal text-ink-2 [animation-delay:160ms]">
          {audience.lead}
        </p>
        <p className="mt-3 animate-rise text-[15px] text-ink-2 [animation-delay:200ms]">{audience.who}</p>
        <div className="mt-7 flex animate-rise flex-wrap items-center justify-center gap-x-7 gap-y-3.5 [animation-delay:240ms]">
          <StoreBadge />
          <ScrollLink href="#example" className="group font-semibold text-ink">
            See an example{' '}
            <span className="inline-block transition-transform duration-300 ease-soft group-hover:translate-y-[3px]">↓</span>
          </ScrollLink>
        </div>

        <div className="relative mt-10 flex h-[440px] items-start justify-center text-left sm:mt-12 sm:h-[530px]">
          {companion && (
            <Parallax speed={-0.05} className="absolute top-14 left-0 z-[3] hidden w-[300px] lg:block">
              <div className="-rotate-3">
                <Mock data={companion} />
              </div>
            </Parallax>
          )}
          <LockScreenFrame
            date={hero.date}
            time={hero.time}
            wallpaper={theme.wallpaper}
            label={`A Lock Screen with a notification from ${hero.push.title}`}
            className="z-[2] animate-phone-in [--w:290px] [animation-delay:150ms] sm:[--w:340px]"
          >
            <NextWidget {...hero.next} />
            <PushCard {...hero.push} className="mt-3 self-stretch" />
            <div className="mt-auto" />
          </LockScreenFrame>
          <Parallax speed={0.05} className="absolute top-32 right-0 z-[3] hidden w-[300px] lg:block">
            <div className="rotate-3">
              <Mock data={hero.floating} />
            </div>
          </Parallax>
        </div>
      </Container>
    </section>
  );
}
