import type { ChartProps } from './buckets';
import { Plot } from './Plot';

export function BarChart({ points, format, label }: ChartProps) {
  return (
    <Plot points={points} format={format} label={label} kind="bar">
      {({ y, hovered }) => (
        <div className="absolute inset-0 flex items-end gap-[2px]">
          {points.map((point, index) => (
            <div key={index} className="flex h-full flex-1 items-end justify-center">
              {point.value > 0 ? (
                <div
                  className={`min-h-[2px] w-full max-w-6 rounded-t-[4px] bg-accent transition-opacity dark:bg-accent-dark ${
                    hovered === index ? 'opacity-75' : ''
                  }`}
                  style={{ height: `${y(point.value)}%` }}
                />
              ) : null}
            </div>
          ))}
        </div>
      )}
    </Plot>
  );
}
