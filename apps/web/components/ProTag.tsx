import { cn } from '@/lib/cn';

/** Marks what needs Syncday Pro. */
export function ProTag({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  return (
    <span
      className={cn(
        'ml-1 inline-block rounded-full px-[7px] py-px align-[2px] text-xs font-bold tracking-wide',
        tone === 'light' ? 'bg-brand-soft text-brand' : 'bg-[#8fb6ff]/15 text-[#a8c6ff]',
      )}
    >
      Pro
    </span>
  );
}
