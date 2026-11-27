import { RANGE_LABEL } from '@/lib/api/format';
import { STAT_RANGES, type StatRange } from '@/lib/api/types';

export function RangePicker({ value, onChange }: { value: StatRange; onChange: (range: StatRange) => void }) {
  return (
    <div
      role="radiogroup"
      aria-label="Období"
      className="inline-flex rounded-xl border border-zinc-200 bg-white p-0.5 dark:border-zinc-800 dark:bg-zinc-900"
    >
      {STAT_RANGES.map((range) => (
        <button
          key={range}
          type="button"
          role="radio"
          aria-checked={range === value}
          onClick={() => onChange(range)}
          className={`cursor-pointer rounded-[10px] px-3 py-1.5 text-sm font-medium transition-colors ${
            range === value
              ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
              : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
          }`}
        >
          {RANGE_LABEL[range]}
        </button>
      ))}
    </div>
  );
}
