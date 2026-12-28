'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

const CLOSE_FALLBACK_MS = 400;

/**
 * A modal card over a dimmed, blurred page: centred on a wide screen, a sheet from the bottom on a phone.
 * It lives in the browser's top layer, so no transform or blur on the page can move or cover it, and it
 * plays its way out whichever way it was closed: the cross, Escape, a click beside it or the caller.
 */
export function Sheet({
  open,
  onClose,
  label,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const pressedOutside = useRef(false);
  const [shown, setShown] = useState(open);
  const [content, setContent] = useState(children);
  if (open && !shown) setShown(true);
  if (open && content !== children) setContent(children);

  const isOpen = useRef(open);
  const close = useRef(onClose);
  useEffect(() => {
    isOpen.current = open;
    close.current = onClose;
  });

  useLayoutEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open) {
      node.dataset.state = 'open';
      if (!node.open) {
        node.showModal();
        panel.current?.focus({ preventScroll: true });
      }
      return;
    }
    node.dataset.state = 'closing';
    const finish = () => {
      node.close();
      setShown(false);
    };
    const timer = setTimeout(finish, CLOSE_FALLBACK_MS);
    const ended = (event: AnimationEvent) => {
      if (event.target === panel.current) finish();
    };
    node.addEventListener('animationend', ended);
    return () => {
      clearTimeout(timer);
      node.removeEventListener('animationend', ended);
    };
  }, [open, shown]);

  if (!shown) return null;

  const outside = (target: EventTarget | null) => !panel.current?.contains(target as Node);

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      className="sheet fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden border-0 bg-transparent p-0 text-inherit outline-none"
      onCancel={(event) => {
        event.preventDefault();
        if (isOpen.current) close.current();
      }}
      onClose={() => {
        if (isOpen.current) close.current();
      }}
      onPointerDown={(event) => {
        pressedOutside.current = outside(event.target);
      }}
      onClick={(event) => {
        if (pressedOutside.current && outside(event.target) && isOpen.current) close.current();
      }}
    >
      <div className="flex h-full items-end justify-center md:items-center md:p-6">
        <div
          ref={panel}
          tabIndex={-1}
          className="sheet-panel relative flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] border border-zinc-200/80 bg-white shadow-[0_-20px_60px_-20px_rgb(15_23_42/0.35)] outline-none md:h-[min(780px,calc(100dvh-48px))] md:max-w-[980px] md:rounded-[28px] md:shadow-[0_50px_120px_-30px_rgb(15_23_42/0.5)] dark:border-white/[0.08] dark:bg-[#0c0e15] dark:shadow-[0_50px_120px_-20px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.06)]"
        >
          {content}
        </div>
      </div>
    </dialog>
  );
}
