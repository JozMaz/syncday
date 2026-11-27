const FULL = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });
const COMPACT = new Intl.NumberFormat('cs-CZ', { notation: 'compact', maximumFractionDigits: 1 });

export const formatValue = (value: number) => FULL.format(value);

/** Whole numbers on an axis that stays under 10 000, compact on one that reaches it. */
export const axisFormatter = (max: number) => (value: number) =>
  max >= 10_000 ? COMPACT.format(value) : FULL.format(value);

/** Round ends a few whole steps apart: from zero for bars, hugging the data for a line. */
export function niceScale(low: number, high: number, steps = 4): { min: number; max: number; ticks: number[] } {
  const rough = Math.max(1, high - low) / steps;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? 10 * magnitude);
  const min = Math.floor(low / step) * step;
  const max = Math.max(min + step, Math.ceil(high / step) * step);
  return { min, max, ticks: Array.from({ length: Math.round((max - min) / step) + 1 }, (_, index) => min + index * step) };
}
