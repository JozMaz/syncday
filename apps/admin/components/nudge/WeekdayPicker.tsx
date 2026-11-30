/** Monday first, as Czech calendars show it; each day's bit counts from Sunday as 0. */
export const DAYS = [
  { bit: 1, label: 'Po' },
  { bit: 2, label: 'Út' },
  { bit: 3, label: 'St' },
  { bit: 4, label: 'Čt' },
  { bit: 5, label: 'Pá' },
  { bit: 6, label: 'So' },
  { bit: 0, label: 'Ne' },
];

export function WeekdayPicker({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <div role="group" aria-label="Dny v týdnu" className="flex flex-wrap gap-1.5">
      {DAYS.map(({ bit, label }) => {
        const on = (value & (1 << bit)) !== 0;
        return (
          <button
            key={bit}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(value ^ (1 << bit))}
            className={`h-9 w-10 cursor-pointer rounded-xl border text-sm font-semibold transition-colors ${
              on
                ? 'border-accent bg-accent text-white dark:border-accent-dark dark:bg-accent-dark'
                : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
