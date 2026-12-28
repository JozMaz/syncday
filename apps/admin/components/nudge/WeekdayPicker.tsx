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
            className={`h-10 w-11 cursor-pointer rounded-xl border text-sm font-semibold transition duration-200 active:scale-95 ${
              on
                ? 'border-transparent bg-linear-to-b from-[#4a7dff] to-accent text-white shadow-[0_6px_16px_-6px_rgb(47_107_255/0.7)]'
                : 'border-zinc-200 bg-white/90 text-zinc-500 hover:border-zinc-300 hover:text-zinc-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
