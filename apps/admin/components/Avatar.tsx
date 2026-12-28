/** A colour of their own, the same for the same person every time. */
export function hueOf(seed: string): number {
  let hash = 0x811c9dc5;
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  return (hash >>> 0) % 360;
}

function initials(name: string | null, email: string | null): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length > 0) return words.slice(0, 2).map((word) => word[0]!.toUpperCase()).join('');
  return (email ?? '?')[0]!.toUpperCase();
}

/** Initials on that colour. */
export function Avatar({
  id,
  name,
  email,
  size = 'md',
}: {
  id: string;
  name: string | null;
  email: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const hue = hueOf(id);
  const box = {
    sm: 'size-7 text-[11px] ring-2',
    md: 'size-9 text-xs ring-2',
    lg: 'size-14 text-lg ring-2',
    xl: 'size-[72px] text-2xl ring-4',
  }[size];
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25)] ring-white dark:ring-zinc-900 ${box}`}
      style={{ background: `linear-gradient(135deg, hsl(${hue} 80% 62%), hsl(${(hue + 40) % 360} 75% 48%))` }}
    >
      {initials(name, email)}
    </span>
  );
}
