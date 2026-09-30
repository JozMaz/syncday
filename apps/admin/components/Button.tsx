import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'danger';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-accent text-white border-accent hover:opacity-90 dark:bg-accent-dark dark:border-accent-dark',
  secondary:
    'bg-white border-zinc-200 hover:bg-zinc-50 dark:bg-zinc-900 dark:border-zinc-700 dark:hover:bg-zinc-800',
  danger:
    'bg-white border-zinc-200 text-red-600 hover:bg-red-50 dark:bg-zinc-900 dark:border-zinc-700 dark:text-red-400 dark:hover:bg-red-950',
};

export function Button({
  variant = 'secondary',
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={`cursor-pointer rounded-xl border px-3.5 py-2 text-sm font-semibold transition disabled:cursor-default disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...rest}
    />
  );
}
