'use client';

import { useRef, type ReactNode } from 'react';

/** A soft light that follows the pointer across the card. */
export function Spotlight({ children, className = '' }: { children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={box}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        box.current?.style.setProperty('--x', `${event.clientX - rect.left}px`);
        box.current?.style.setProperty('--y', `${event.clientY - rect.top}px`);
      }}
      className={`group relative isolate overflow-hidden transition duration-300 hover:-translate-y-0.5 ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            'radial-gradient(320px circle at var(--x, 50%) var(--y, 50%), rgb(47 107 255 / 0.12), transparent 65%)',
        }}
      />
      {children}
    </div>
  );
}
