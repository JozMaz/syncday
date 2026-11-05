import { audiences } from '@/lib/audiences';
import { cn } from '@/lib/cn';

/** Moves between the audience pages, and says which one this is. */
export function AudienceSwitch({ current }: { current: string }) {
  return (
    <nav aria-label="Who it's for" className="flex animate-rise flex-wrap items-center justify-center gap-x-3 gap-y-2">
      <span className="text-[15px] font-semibold text-ink-2">Syncday for</span>
      <div className="inline-flex rounded-full bg-white/55 p-1 backdrop-blur-md">
        {audiences.map((audience) => (
          <a
            key={audience.slug}
            href={`/for/${audience.slug}`}
            aria-current={audience.slug === current ? 'page' : undefined}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-[15px] font-semibold transition duration-300 ease-soft',
              audience.slug === current ? 'bg-white text-ink shadow-[0_1px_3px_rgb(16_24_40/0.12)]' : 'text-ink-2 hover:text-ink',
            )}
          >
            {audience.name}
          </a>
        ))}
      </div>
    </nav>
  );
}
