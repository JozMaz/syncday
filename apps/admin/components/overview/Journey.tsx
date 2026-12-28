import { funnelSteps } from '@/lib/funnel';
import type { Stats } from '@/lib/api/types';
import { Card } from '../Card';
import { formatValue } from '../charts/scale';

/** How far people get, each step as a share of everyone who signed up and of the step before. */
export function Journey({ stats, className = '' }: { stats: Stats; className?: string }) {
  const steps = funnelSteps(stats);
  const base = Math.max(1, stats.users.total);

  return (
    <Card title="Cesta uživatele" icon="funnel" className={className}>
      <ol className="flex flex-col gap-3">
        {steps.map((step, index) => {
          const share = Math.min(100, (step.value / base) * 100);
          const before = steps[index - 1]?.value;
          const kept = before && step.value <= before ? Math.round((step.value / before) * 100) : null;
          return (
            <li key={step.label} className="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[minmax(0,10rem)_1fr_auto]">
              <span className="truncate text-zinc-600 dark:text-zinc-300">{step.label}</span>
              <div className="h-7 overflow-hidden rounded-lg bg-zinc-100/80 dark:bg-white/[0.04]">
                <div
                  className="flex h-full min-w-[3px] items-center justify-end rounded-lg bg-linear-to-r from-accent/85 to-violet-500/85 px-2 font-mono text-[11px] font-semibold text-white transition-[width] duration-700 ease-out"
                  style={{ width: `${Math.max(share, step.value ? 1 : 0)}%`, opacity: 1 - index * 0.08 }}
                >
                  {share >= 12 ? <span className="hidden whitespace-nowrap sm:inline">{Math.round(share)} %</span> : null}
                </div>
              </div>
              <span className="text-right whitespace-nowrap tabular-nums sm:w-24">
                <span className="font-semibold tabular-nums">{formatValue(step.value)}</span>
                {kept !== null ? (
                  <span className={`ml-1.5 text-xs ${kept < 50 ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-400'}`}>
                    {kept} %
                  </span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-xs text-zinc-400 dark:text-zinc-500">
        Pruh je podíl ze všech registrovaných, malé číslo vpravo podíl z kroku nad ním (oranžově, když zůstane méně než polovina).
      </p>
    </Card>
  );
}
