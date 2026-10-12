import { Container } from '@/components/Container';
import { Reveal } from '@/components/Reveal';
import { StoreBadge } from '@/components/StoreBadge';
import { SupportEmail } from '@/components/SupportEmail';

export function Closing() {
  return (
    <section className="pt-6 pb-16 sm:pb-24">
      <Container>
        <Reveal className="relative overflow-hidden rounded-[40px] bg-ink px-6 py-16 text-center text-white sm:py-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_0%,rgb(10_114_240/0.35),transparent_70%)]"
          />
          <img
            src="/icon.svg"
            alt=""
            width={88}
            height={88}
            className="relative mx-auto mb-7 size-[88px] drop-shadow-[0_14px_30px_rgb(10_114_240/0.45)]"
          />
          <h2 className="relative text-[clamp(36px,5.2vw,64px)] leading-[1.02] font-bold tracking-[-0.035em]">Your day, in sync.</h2>
          <p className="relative mx-auto mt-[18px] max-w-[34em] text-[19px] text-[#a3a5b1]">
            Syncday is coming soon to the App Store. Questions in the meantime? Write to{' '}
            <SupportEmail className="text-[#8fb6ff] hover:underline" />.
          </p>
          <div className="relative mt-[34px]">
            <StoreBadge tone="light" />
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
