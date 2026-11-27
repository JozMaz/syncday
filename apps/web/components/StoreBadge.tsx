import { site } from '@/lib/site';

/** Apple's own badge, used unchanged as its guidelines ask: black on light sections, white on dark ones. */
export function StoreBadge({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  return (
    <a href={site.appStore.url} className="inline-block rounded-[10px] transition-opacity hover:opacity-85">
      <img
        src={tone === 'dark' ? '/app-store-badge.svg' : '/app-store-badge-white.svg'}
        alt="Download Syncday on the App Store"
        width={162}
        height={54}
        className="h-[54px] w-auto"
      />
    </a>
  );
}
