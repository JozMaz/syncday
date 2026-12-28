import { Icon, type IconName } from '../icons';

const ROUND =
  'flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/75 text-zinc-600 shadow-[0_2px_8px_-2px_rgb(15_23_42/0.15)] ring-1 ring-zinc-900/[0.06] backdrop-blur-md transition hover:bg-white hover:text-zinc-900 active:scale-95 disabled:pointer-events-none disabled:opacity-35 dark:bg-zinc-800/70 dark:text-zinc-300 dark:ring-white/10 dark:hover:bg-zinc-700/80 dark:hover:text-white';

function RoundButton({ icon, label, onClick }: { icon: IconName; label: string; onClick?: () => void }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={!onClick} onClick={onClick} className={ROUND}>
      <Icon name={icon} className="size-[18px]" />
    </button>
  );
}

/** Previous, next and close, kept in the corner while the sheet scrolls under them. */
export function SheetToolbar({ onPrev, onNext, onClose }: { onPrev?: () => void; onNext?: () => void; onClose: () => void }) {
  return (
    <div className="sticky top-0 z-20 h-0">
      <div className="absolute top-4 right-4 flex items-center gap-1.5 md:top-5 md:right-5">
        <RoundButton icon="left" label="Předchozí (←)" onClick={onPrev} />
        <RoundButton icon="right" label="Další (→)" onClick={onNext} />
        <span className="mx-1 h-5 w-px bg-zinc-900/10 dark:bg-white/10" />
        <RoundButton icon="close" label="Zavřít (Esc)" onClick={onClose} />
      </div>
    </div>
  );
}
