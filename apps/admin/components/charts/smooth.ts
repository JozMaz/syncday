type Point = readonly [number, number];

/**
 * A curve through every point that never overshoots between two of them
 * (Fritsch–Carlson monotone cubic), so a flat week stays flat and a peak stays
 * where it was.
 */
export function smoothPath(points: readonly Point[]): string {
  if (points.length === 0) return '';
  if (points.length < 3) return points.map(([x, y], index) => `${index ? 'L' : 'M'}${x},${y}`).join(' ');

  const slopes = points.slice(1).map(([x, y], index) => (y - points[index]![1]) / (x - points[index]![0] || 1));
  const tangents = points.map((_, index) => {
    if (index === 0) return slopes[0]!;
    if (index === points.length - 1) return slopes.at(-1)!;
    const [before, after] = [slopes[index - 1]!, slopes[index]!];
    return before * after <= 0 ? 0 : (before + after) / 2;
  });

  slopes.forEach((slope, index) => {
    if (slope === 0) {
      tangents[index] = 0;
      tangents[index + 1] = 0;
      return;
    }
    const a = tangents[index]! / slope;
    const b = tangents[index + 1]! / slope;
    const length = Math.hypot(a, b);
    if (length > 3) {
      tangents[index] = (3 / length) * a * slope;
      tangents[index + 1] = (3 / length) * b * slope;
    }
  });

  return points
    .map(([x, y], index) => {
      if (index === 0) return `M${x},${y}`;
      const [px, py] = points[index - 1]!;
      const third = (x - px) / 3;
      return `C${px + third},${py + tangents[index - 1]! * third} ${x - third},${y - tangents[index]! * third} ${x},${y}`;
    })
    .join(' ');
}
