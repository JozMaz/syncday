export const RAIL_WIDTH = 54;
export const CARD_MIN_HEIGHT = 56;
export const CARD_MAX_HEIGHT = 200;
export const GAP_HEIGHT = 34;

/**
 * Softly proportional rather than linear: a 15-minute block stays readable and
 * an 8-hour sleep block does not take over eight screens.
 */
export function cardHeightFor(durationMin: number): number {
  const scaled = CARD_MIN_HEIGHT + (durationMin - 30) * 0.35;
  return Math.round(Math.min(CARD_MAX_HEIGHT, Math.max(CARD_MIN_HEIGHT, scaled)));
}

/** Height of one previewed checklist line. */
export const CHECKLIST_LINE_HEIGHT = 20;

/** Space the title and meta rows need before any checklist lines. */
const CARD_HEADER_HEIGHT = 52;

/** The line naming the group and who added the event. */
const SHARED_BADGE_HEIGHT = 18;

/**
 * A card grows only as far as the lines it is allowed to show, so duration
 * still drives the day's rhythm rather than the length of someone's list.
 */
export function cardHeightWithChecklist(
  durationMin: number,
  lines: number,
  shared = false,
): number {
  const base = cardHeightFor(durationMin) + (shared ? SHARED_BADGE_HEIGHT : 0);
  if (lines === 0) return base;
  return Math.max(base, CARD_HEADER_HEIGHT + lines * CHECKLIST_LINE_HEIGHT + (shared ? SHARED_BADGE_HEIGHT : 0));
}
