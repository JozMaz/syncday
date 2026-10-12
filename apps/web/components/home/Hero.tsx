import type { CSSProperties } from 'react';
import { Container } from '@/components/Container';
import { Parallax } from '@/components/Parallax';
import { PhoneShot } from '@/components/PhoneFrame';
import { ScrollLink } from '@/components/ScrollLink';
import { StoreBadge } from '@/components/StoreBadge';
import { TimeBlock, type BlockColor } from '@/components/TimeBlock';
import { DayWidget } from '@/components/widgets/DayWidget';

const hours = ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00'];

const blocks: { color: BlockColor; label: string; time: string; align: 'left' | 'right'; style: CSSProperties }[] = [
  { color: 'peach', label: 'Breakfast', time: '07:15', align: 'left', style: { top: '6%', left: '7%', width: '36%', height: '8%' } },
  { color: 'aqua', label: 'School run', time: '07:45', align: 'right', style: { top: '16%', right: 0, width: '38%', height: '9%' } },
  { color: 'sky', label: 'Deep work', time: '09:00', align: 'left', style: { top: '38%', left: '4%', width: '40%', height: '24%' } },
  { color: 'lavender', label: 'Sprint planning', time: '10:00', align: 'right', style: { top: '53%', right: '3%', width: '34%', height: '10%' } },
  { color: 'mint', label: 'Call with Priya', time: '11:15', align: 'left', style: { top: '70%', left: '9%', width: '33%', height: '9%' } },
  { color: 'rose', label: 'Lunch', time: '12:30', align: 'right', style: { top: '86%', right: '5%', width: '30%', height: '9%' } },
];

export function Hero() {
  return (
    <section className="relative overflow-clip pt-8 pb-16 sm:pt-14 lg:pb-28">
      <Container className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <p className="mb-3.5 animate-rise text-[15px] font-semibold text-brand">Day planner for iPhone</p>
          <h1 className="text-[clamp(56px,9vw,120px)] leading-[0.95] font-bold tracking-[-0.045em]">
            <span className="block animate-rise">Your day,</span>
            <span className="block animate-rise [animation-delay:80ms]">in sync.</span>
          </h1>
          <p className="mt-7 max-w-[34em] animate-rise text-[clamp(18px,1.6vw,21px)] leading-normal text-ink-2 [animation-delay:160ms]">
            Syncday lays your day out in blocks of time, keeps what&apos;s on now in view, and shares the plans that matter with your
            family, your team or your club.
          </p>
          <div className="mt-9 flex animate-rise flex-wrap items-center gap-x-7 gap-y-3.5 [animation-delay:240ms]">
            <StoreBadge />
            <ScrollLink href="#day" className="group font-semibold text-ink">
              See how it works{' '}
              <span className="inline-block transition-transform duration-300 ease-soft group-hover:translate-y-[3px]">↓</span>
            </ScrollLink>
          </div>
        </div>

        <div className="relative flex items-start justify-center pt-6 sm:min-h-[760px]">
          <div className="absolute inset-x-[-40px] inset-y-10 hidden sm:block lg:right-[-40px] lg:left-[-60px]" aria-hidden="true">
            {hours.map((hour, index) => (
              <div key={hour} className="absolute inset-x-0 border-t border-dashed border-ink/10" style={{ top: `${4 + index * 16}%` }}>
                <span className="absolute -top-2.5 left-0 bg-paper pr-2 font-mono text-xs font-medium text-ink-3">{hour}</span>
              </div>
            ))}
            {blocks.map((block, index) => (
              <TimeBlock
                key={block.label}
                color={block.color}
                label={block.label}
                time={block.time}
                align={block.align}
                className="animate-block-in"
                style={{ ...block.style, animationDelay: `${350 + index * 120}ms` }}
              />
            ))}
          </div>

          <PhoneShot
            src="/img/today.webp"
            lazy={false}
            alt="The Today screen: a shared announcement, Sprint planning on now with 40 minutes left, and today's habits."
            className="z-[2] animate-phone-in [--w:280px] [animation-delay:150ms] sm:[--w:330px]"
          />

          <Parallax speed={-0.12} className="absolute -top-6 -left-32 z-[3] hidden sm:block">
            <Notification />
          </Parallax>
          <Parallax speed={0.1} className="absolute -right-16 bottom-[40px] z-[3] hidden w-[170px] sm:block">
            <DayWidget size="small" className="h-[170px]" />
          </Parallax>
        </div>
      </Container>
    </section>
  );
}

/** The morning briefing, as it arrives on the Lock Screen. */
function Notification() {
  return (
    <div
      aria-hidden="true"
      className="w-[300px] rounded-[20px] bg-[#fafafc]/80 p-3 shadow-[0_18px_40px_-16px_rgb(16_24_40/0.35),inset_0_0_0_1px_rgb(255_255_255/0.7)] backdrop-blur-lg backdrop-saturate-200 sm:px-3.5"
    >
      <div className="flex items-center gap-2 text-xs text-ink-3">
        <img src="/icon.svg" alt="" className="size-5" />
        <span>SYNCDAY</span>
        <span className="ml-auto">now</span>
      </div>
      <strong className="mt-1.5 block text-sm">Good morning</strong>
      <p className="mt-0.5 text-sm leading-snug text-ink-2">6 plans today · first up: Breakfast at 07:15.</p>
    </div>
  );
}
