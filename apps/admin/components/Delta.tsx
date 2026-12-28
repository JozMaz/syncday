import { Icon } from './icons';

const TONE = {
  up: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  down: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
  flat: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-300',
};

/** A rise or a fall against the previous period: a percentage, or the plain gain when there was nothing before. */
export function Delta({ current, previous, against }: { current: number; previous: number; against: string }) {
  if (current === 0 && previous === 0) return null;

  const direction = current > previous ? 'up' : current < previous ? 'down' : 'flat';
  const amount =
    previous === 0
      ? `+${current}`
      : `${current >= previous ? '+' : '−'}${Math.abs(Math.round(((current - previous) / previous) * 100))} %`;

  return (
    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
      <span className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-semibold whitespace-nowrap ${TONE[direction]}`}>
        {direction === 'flat' ? null : <Icon name={direction} className="size-3" />}
        {amount}
      </span>
      <span className="text-zinc-400 dark:text-zinc-500">{against}</span>
    </div>
  );
}
