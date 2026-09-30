import { Card } from './Card';

const iso = (date: Date) => date.toISOString().slice(0, 10);

/** One bar a day for the last `span` days, days without a sign-up included. */
export function SignupChart({ days, span }: { days: { day: string; count: number }[]; span: number }) {
  const counts = new Map(days.map((d) => [d.day, d.count]));
  const series = Array.from({ length: span }, (_, index) => {
    const day = iso(new Date(Date.now() - (span - 1 - index) * 86_400_000));
    return { day, count: counts.get(day) ?? 0 };
  });
  const max = Math.max(1, ...series.map((d) => d.count));

  return (
    <Card title={`Registrace za posledních ${span} dní`}>
      <div className="flex h-36 items-end gap-[3px] pt-2" role="img" aria-label="Registrace po dnech">
        {series.map((d) => (
          <div
            key={d.day}
            title={`${d.day}: ${d.count}`}
            className="min-h-0.5 flex-1 rounded-t bg-accent/85 dark:bg-accent-dark/85"
            style={{ height: `${(d.count / max) * 100}%` }}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-zinc-400">
        <span>{series[0]?.day}</span>
        <span>dnes</span>
      </div>
    </Card>
  );
}
