'use client';

import { useLayoutEffect, useRef, useState } from 'react';

interface Pill {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** A row of mutually exclusive choices whose highlight glides to the one picked; on a narrow screen it wraps instead of hiding some. */
export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
  size = 'md',
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
}) {
  const group = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const [pill, setPill] = useState<Pill | null>(null);
  const index = options.findIndex((option) => option.value === value);
  const labels = options.map((option) => option.label).join('|');

  useLayoutEffect(() => {
    const place = () => {
      const button = buttons.current[index];
      setPill(
        button ? { left: button.offsetLeft, top: button.offsetTop, width: button.offsetWidth, height: button.offsetHeight } : null,
      );
    };
    place();
    const observer = new ResizeObserver(place);
    if (group.current) observer.observe(group.current);
    return () => observer.disconnect();
  }, [index, labels]);

  return (
    <div
      ref={group}
      role="radiogroup"
      aria-label={label}
      className="relative inline-flex max-w-full flex-wrap rounded-xl border border-zinc-200/80 bg-zinc-100/80 p-1 dark:border-white/[0.07] dark:bg-white/[0.04]"
    >
      {pill ? (
        <span
          aria-hidden="true"
          className="absolute rounded-[9px] bg-white shadow-[0_1px_3px_rgb(0_0_0/0.1)] transition-[left,top,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] dark:bg-white/[0.1] dark:shadow-none"
          style={pill}
        />
      ) : null}
      {options.map((option, i) => (
        <button
          key={option.value}
          ref={(node) => {
            buttons.current[i] = node;
          }}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          onClick={() => onChange(option.value)}
          className={`relative cursor-pointer rounded-[9px] font-medium whitespace-nowrap transition-colors ${
            size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm'
          } ${
            option.value === value
              ? 'text-zinc-900 dark:text-white'
              : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
