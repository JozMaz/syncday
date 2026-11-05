import { cn } from '@/lib/cn';

/** A notification as it arrives on the Lock Screen. */
export function PushCard({
  title,
  body,
  when = 'now',
  className,
}: {
  title: string;
  body: string;
  when?: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'rounded-[20px] bg-[#fafafc]/80 p-3 text-ink shadow-[0_18px_40px_-16px_rgb(16_24_40/0.35),inset_0_0_0_1px_rgb(255_255_255/0.7)] backdrop-blur-lg backdrop-saturate-200 sm:px-3.5',
        className,
      )}
    >
      <div className="flex items-center gap-2 text-xs text-ink-3">
        <img src="/icon.svg" alt="" className="size-5" />
        <span>SYNCDAY</span>
        <span className="ml-auto">{when}</span>
      </div>
      <strong className="mt-1.5 block text-sm">{title}</strong>
      <p className="mt-0.5 text-sm leading-snug text-ink-2">{body}</p>
    </div>
  );
}
