import { cn } from '@/lib/cn';

/** Stands in for the App Store badge until the app is out. */
export function StoreBadge({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  return (
    <span
      className={cn(
        'inline-flex flex-col rounded-[14px] px-5 pt-[11px] pb-2.5 leading-tight',
        tone === 'dark' ? 'bg-ink text-white' : 'bg-white text-ink',
      )}
    >
      <small className={cn('text-xs font-medium', tone === 'dark' ? 'text-white/65' : 'text-ink-3')}>Coming soon to the</small>
      <strong className="text-lg tracking-tight">App Store</strong>
    </span>
  );
}
