import { cn } from '@/lib/cn';

const tints = ['#ffdcc2', '#dcd8ff', '#c6eef8', '#cdf2e2', '#ffd9e6', '#d4e6ff'];

const initials = (name: string) =>
  name
    .split(' ')
    .filter((word) => /^[A-Z]/.test(word) && !/^(Ms|Mr|Mrs|Coach)$/.test(word))
    .map((word) => word[0])
    .slice(0, 2)
    .join('');

function tintOf(name: string) {
  const sum = [...name].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return tints[sum % tints.length];
}

/** Someone in a group, the way the app draws people with no photo: initials on a soft tint. */
export function Face({ name, className }: { name: string; className?: string }) {
  return (
    <span
      className={cn('grid size-[26px] shrink-0 place-items-center rounded-full text-[10px] font-bold text-ink/65', className)}
      style={{ background: tintOf(name) }}
    >
      {initials(name)}
    </span>
  );
}
