'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

/**
 * Drifts against the scroll by `speed` times its distance from the middle of
 * the screen, so floating pieces sit at a different depth from the page.
 */
export function Parallax({
  speed,
  className,
  style,
  children,
}: {
  speed: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = element.parentElement?.getBoundingClientRect();
      if (!box) return;
      const offset = (box.top + box.height / 2 - window.innerHeight / 2) * speed;
      element.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [speed]);

  return (
    <div ref={ref} className={className} style={{ ...style, willChange: 'transform' }}>
      {children}
    </div>
  );
}
