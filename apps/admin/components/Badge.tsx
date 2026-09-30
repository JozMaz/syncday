export function Badge({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'accent' }) {
  const colors =
    tone === 'accent'
      ? 'bg-blue-50 text-accent dark:bg-blue-950 dark:text-accent-dark'
      : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300';
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${colors}`}>{label}</span>;
}
