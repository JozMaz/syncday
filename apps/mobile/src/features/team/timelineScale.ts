/** The part of the day the team view draws, and where a minute lands on it. */
export const VIEW_FROM = 7 * 60;
export const VIEW_TO = 21 * 60;

export function position(minute: number): number {
  const clamped = Math.min(VIEW_TO, Math.max(VIEW_FROM, minute));
  return (clamped - VIEW_FROM) / (VIEW_TO - VIEW_FROM);
}

export const HOUR_MARKS = [8, 10, 12, 14, 16, 18, 20];
