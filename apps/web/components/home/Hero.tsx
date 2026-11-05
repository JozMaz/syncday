import { Container } from '@/components/Container';
import { HourBlocks, type PlacedBlock } from '@/components/HourBlocks';
import { Parallax } from '@/components/Parallax';
import { PhoneShot } from '@/components/PhoneFrame';
import { PushCard } from '@/components/PushCard';
import { ScrollLink } from '@/components/ScrollLink';
import { StoreBadge } from '@/components/StoreBadge';
import { DayWidget } from '@/components/widgets/DayWidget';

const hours = ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00'];

const blocks: PlacedBlock[] = [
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
          <HourBlocks hours={hours} blocks={blocks} />

          <PhoneShot
            src="/img/today.webp"
            lazy={false}
            alt="The Today screen: a shared announcement, Sprint planning on now with 40 minutes left, and today's habits."
            className="z-[2] animate-phone-in [--w:280px] [animation-delay:150ms] sm:[--w:330px]"
          />

          <Parallax speed={-0.12} className="absolute -top-6 -left-32 z-[3] hidden sm:block">
            <PushCard title="Good morning" body="6 plans today · first up: Breakfast at 07:15." className="w-[300px]" />
          </Parallax>
          <Parallax speed={0.1} className="absolute -right-16 bottom-[40px] z-[3] hidden w-[170px] sm:block">
            <DayWidget size="small" className="h-[170px]" />
          </Parallax>
        </div>
      </Container>
    </section>
  );
}
