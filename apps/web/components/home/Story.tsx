'use client';

import { useEffect, useRef, useState } from 'react';
import { PhoneFrame, PhoneShot } from '@/components/PhoneFrame';
import { ProTag } from '@/components/ProTag';
import { cn } from '@/lib/cn';
import type { StoryStep } from '@/lib/content';

/**
 * A tour told in steps beside one phone that stays put: as each step reaches
 * the middle of the screen, the phone crossfades to its screen. On narrow
 * screens every step carries its own phone instead.
 */
export function Story({ steps }: { steps: StoryStep[] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(refs.current.indexOf(entry.target as HTMLElement));
        }
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    refs.current.forEach((element) => element && observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="grid gap-16 md:grid-cols-2">
      <div>
        {steps.map((step, index) => (
          <article
            key={step.title}
            ref={(element) => {
              refs.current[index] = element;
            }}
            className={cn(
              'flex flex-col justify-center py-9 transition-opacity duration-500 ease-soft md:min-h-[78vh] md:max-w-[460px] md:py-0',
              index === active ? 'md:opacity-100' : 'md:opacity-30',
            )}
          >
            <span className="mb-4 font-mono text-sm text-ink-3">{String(index + 1).padStart(2, '0')}</span>
            <h3 className="text-[clamp(24px,2.4vw,30px)] leading-[1.12] font-bold tracking-[-0.02em]">{step.title}</h3>
            <p className="mt-4 text-[19px] text-ink-2">
              {step.body}
              {step.pro && <ProTag />}
            </p>
            <PhoneShot src={step.image} className="mx-auto mt-8 [--w:280px] md:hidden" />
          </article>
        ))}
      </div>

      <div className="relative hidden md:block" aria-hidden="true">
        <PhoneFrame className="sticky top-[max(84px,calc(50vh-370px))] mx-auto [--w:330px]">
          {steps.map((step, index) => (
            <img
              key={step.image}
              src={step.image}
              alt=""
              width={780}
              height={1695}
              loading={index === 0 ? 'eager' : 'lazy'}
              decoding="async"
              className={cn(
                'absolute inset-0 size-full transition-[opacity,transform] duration-700 ease-soft',
                index === active ? 'scale-100 opacity-100' : 'scale-[1.03] opacity-0',
              )}
            />
          ))}
        </PhoneFrame>
      </div>
    </div>
  );
}
