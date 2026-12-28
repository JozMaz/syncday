'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** A panel that slides in from the right over a dimmed page; Escape or a click outside closes it. */
export function Drawer({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    /** A menu inside that closes on Escape marks the key as used, so only the menu goes. */
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) onClose();
    };
    document.addEventListener('keydown', escape);
    panel.current?.focus();
    return () => document.removeEventListener('keydown', escape);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 animate-fade bg-zinc-950/30 backdrop-blur-[2px] dark:bg-black/50" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className="absolute inset-y-0 right-0 flex w-full max-w-[460px] animate-slide-in flex-col overflow-y-auto border-l border-zinc-200/80 bg-zinc-50/95 shadow-[-24px_0_60px_-24px_rgb(15_23_42/0.35)] outline-none backdrop-blur-2xl dark:border-white/[0.07] dark:bg-[#0b0c12]/95"
      >
        {children}
      </div>
    </div>
  );
}
