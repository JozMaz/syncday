import type { ChartProps } from './buckets';
import { Plot } from './Plot';

export function BarChart({ points, format, label }: ChartProps) {
  return (
    <Plot points={points} format={format} label={label} kind="bar">
      {({ y, hovered }) => (
        <div className="absolute inset-0 flex items-end gap-[3px]">
          {points.map((point, index) => (
            <div key={index} className="flex h-full flex-1 items-end justify-center">
              {point.value > 0 ? (
                <div
                  className={`min-h-[3px] w-full max-w-7 origin-bottom animate-rise rounded-t-md bg-linear-to-t from-accent to-violet-500 transition-opacity duration-200 ${
                    hovered !== null && hovered !== index ? 'opacity-40' : ''
                  }`}
                  style={{ height: `${y(point.value)}%`, animationDelay: `${Math.min(index * 12, 400)}ms` }}
                />
              ) : null}
            </div>
          ))}
        </div>
      )}
    </Plot>
  );
}
