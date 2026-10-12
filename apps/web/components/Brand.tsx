import { cn } from '@/lib/cn';

/** The app icon and the name, linking home. */
export function Brand({ className }: { className?: string }) {
  return (
    <a href="/" className={cn('inline-flex items-center gap-2.5 text-[19px] font-bold tracking-tight text-ink', className)}>
      <img src="/icon.svg" alt="" width={30} height={30} className="size-[30px]" />
      <span>Syncday</span>
    </a>
  );
}
