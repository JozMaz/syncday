import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

const VARIANTS: Record<Variant, string> = {
  primary:
    'border-transparent bg-linear-to-b from-[#4a7dff] to-accent text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_6px_20px_-6px_rgb(47_107_255/0.6)] hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_8px_26px_-6px_rgb(47_107_255/0.75)] hover:brightness-110',
  secondary:
    'border-zinc-200 bg-white/90 text-zinc-800 shadow-[0_1px_2px_rgb(0_0_0/0.05)] hover:border-zinc-300 hover:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-100 dark:hover:bg-white/[0.09]',
  danger:
    'border-rose-200 bg-white/90 text-rose-600 hover:bg-rose-50 dark:border-rose-500/25 dark:bg-rose-500/5 dark:text-rose-300 dark:hover:bg-rose-500/10',
  ghost:
    'border-transparent text-zinc-500 hover:bg-zinc-900/[0.05] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' }) {
  return (
    <button
      type="button"
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border font-semibold outline-none transition duration-200 focus-visible:ring-4 focus-visible:ring-accent/20 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${
        size === 'sm' ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-sm'
      } ${VARIANTS[variant]} ${className}`}
      {...rest}
    />
  );
}
