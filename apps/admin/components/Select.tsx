'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './icons';
import { FIELD, POPOVER } from './surface';

export interface SelectOption<T> {
  value: T;
  label: string;
  hint?: string;
}

interface Props<T> {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  /** Read out for the button and the list; the page shows its own caption. */
  label: string;
  className?: string;
  disabled?: boolean;
}

const MENU_ROOM = 280;
const GAP = 6;

/** Pinned to the button but drawn over everything, so no card or drawer can clip or cover it. */
function placeMenu(button: DOMRect): { style: CSSProperties; upward: boolean } {
  const upward = window.innerHeight - button.bottom < MENU_ROOM && button.top > MENU_ROOM;
  return {
    upward,
    style: {
      position: 'fixed',
      left: button.left,
      minWidth: button.width,
      ...(upward ? { bottom: window.innerHeight - button.top + GAP } : { top: button.bottom + GAP }),
    },
  };
}

/** A button that opens a list, worked by mouse or keys like a native select, but drawn to match the admin. */
export function Select<T extends string | number>({
  value,
  options,
  onChange,
  label,
  className = '',
  disabled,
}: Props<T>) {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<{
    style: CSSProperties;
    upward: boolean;
  } | null>(null);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const id = useId();
  const selected = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  useEffect(() => {
    if (!open) return;
    const inside = (target: EventTarget | null) =>
      root.current?.contains(target as Node) || list.current?.contains(target as Node);
    const outside = (event: PointerEvent) => {
      if (!inside(event.target)) setOpen(false);
    };
    const moved = (event: Event) => {
      if (!inside(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    window.addEventListener('scroll', moved, true);
    window.addEventListener('resize', moved);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('scroll', moved, true);
      window.removeEventListener('resize', moved);
    };
  }, [open]);

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const show = () => {
    const box = root.current?.getBoundingClientRect();
    if (!box) return;
    setMenu(placeMenu(box));
    setActive(selected);
    setOpen(true);
  };
  const choose = (index: number) => {
    const option = options[index];
    if (option) onChange(option.value);
    setOpen(false);
  };

  const jumpTo = (key: string) => {
    const now = Date.now();
    typed.current = {
      text: now - typed.current.at < 700 ? typed.current.text + key : key,
      at: now,
    };
    const match = options.findIndex((option) =>
      option.label.toLowerCase().startsWith(typed.current.text.toLowerCase()),
    );
    if (match >= 0) setActive(match);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const last = options.length - 1;
    const step = (by: number) => (open ? setActive((index) => Math.min(last, Math.max(0, index + by))) : show());
    const actions: Record<string, () => void> = {
      ArrowDown: () => step(1),
      ArrowUp: () => step(-1),
      Home: () => setActive(0),
      End: () => setActive(last),
      Enter: () => (open ? choose(active) : show()),
      ' ': () => (open ? choose(active) : show()),
    };
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    } else if (event.key === 'Tab') {
      setOpen(false);
    } else if (actions[event.key]) {
      event.preventDefault();
      actions[event.key]!();
    } else if (open && event.key.length === 1) {
      jumpTo(event.key);
    }
  };

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={label}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        className={`${FIELD} flex w-full cursor-pointer items-center justify-between gap-3 pr-2.5 text-left font-medium`}
      >
        <span className="truncate">{options[selected]?.label ?? '—'}</span>
        <span className="flex size-6 items-center justify-center rounded-md bg-zinc-100 text-zinc-500 dark:bg-white/[0.06] dark:text-zinc-400">
          <Icon name="chevron" className={`size-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>
      {open && menu
        ? createPortal(
            <ul
              id={`${id}-list`}
              ref={list}
              role="listbox"
              aria-label={label}
              tabIndex={-1}
              style={menu.style}
              className={`${POPOVER} z-[60] max-h-64 animate-pop overflow-auto p-1 ${menu.upward ? 'origin-bottom' : 'origin-top'}`}
            >
              {options.map((option, index) => (
                <li
                  key={String(option.value)}
                  id={`${id}-${index}`}
                  role="option"
                  aria-selected={index === selected}
                  onPointerEnter={() => setActive(index)}
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => choose(index)}
                  className={`flex cursor-pointer items-center justify-between gap-4 rounded-lg px-2.5 py-2 text-sm whitespace-nowrap ${
                    index === active ? 'bg-zinc-100 dark:bg-white/[0.07]' : ''
                  } ${index === selected ? 'font-semibold text-accent dark:text-accent-dark' : ''}`}
                >
                  <span className="flex flex-col">
                    {option.label}
                    {option.hint ? <span className="text-xs font-normal text-zinc-400">{option.hint}</span> : null}
                  </span>
                  <Icon name="check" className={`size-4 ${index === selected ? '' : 'invisible'}`} />
                </li>
              ))}
            </ul>,
            document.body,
          )
        : null}
    </div>
  );
}
