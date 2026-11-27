const TONE = {
  up: 'text-emerald-600 dark:text-emerald-400',
  down: 'text-red-600 dark:text-red-400',
  flat: 'text-zinc-500 dark:text-zinc-400',
};

const ARROW = { up: '▲', down: '▼', flat: '■' };

/** A rise or a fall against the previous period: a percentage, or the plain gain when there was nothing before. */
export function Delta({ current, previous, against }: { current: number; previous: number; against: string }) {
  if (current === 0 && previous === 0) return null;

  const direction = current > previous ? 'up' : current < previous ? 'down' : 'flat';
  const amount =
    previous === 0
      ? `+${current}`
      : `${current >= previous ? '+' : '−'}${Math.abs(Math.round(((current - previous) / previous) * 100))} %`;

  return (
    <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1 text-xs">
      <span className={`font-semibold whitespace-nowrap ${TONE[direction]}`}>
        <span aria-hidden="true" className="mr-0.5 text-[9px]">
          {ARROW[direction]}
        </span>
        {amount}
      </span>
      <span className="text-zinc-400 dark:text-zinc-500">{against}</span>
    </div>
  );
}
