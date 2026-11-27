import type { ChartPoint } from './buckets';

/** Every label when there are a few, otherwise five spread evenly with the ends kept inside. */
function shown(count: number): number[] {
  if (count <= 8) return Array.from({ length: count }, (_, index) => index);
  return [...new Set([0, 0.25, 0.5, 0.75, 1].map((share) => Math.round(share * (count - 1))))];
}

export function XLabels({ points }: { points: ChartPoint[] }) {
  const count = points.length;
  const few = count <= 8;

  return (
    <div className="relative mt-2 h-4 text-[11px] leading-none whitespace-nowrap text-zinc-400 dark:text-zinc-500">
      {shown(count).map((index) => {
        const edge = !few && (index === 0 || index === count - 1);
        const style = edge
          ? index === 0
            ? { left: 0 }
            : { right: 0 }
          : { left: `${((index + 0.5) / count) * 100}%`, transform: 'translateX(-50%)' };
        return (
          <span key={index} className="absolute top-0" style={style}>
            {points[index]!.label}
          </span>
        );
      })}
    </div>
  );
}
