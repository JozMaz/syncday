/** Roughly how the message lands on a Lock Screen, so its length can be judged. */
export function NotificationPreview({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex gap-3 rounded-2xl bg-zinc-100 p-3 dark:bg-zinc-800">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-[9px] bg-accent text-sm font-bold text-white">
        S
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate text-[13px] font-semibold">{title || 'Titulek'}</span>
          <span className="shrink-0 text-xs text-zinc-500">teď</span>
        </div>
        <p className="line-clamp-4 text-[13px] leading-snug whitespace-pre-line text-zinc-700 dark:text-zinc-300">{body || 'Text zprávy'}</p>
      </div>
    </div>
  );
}
