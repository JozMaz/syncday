import type { MarkOutcome, Priority } from '@scheduler/core';
import { withAlpha } from '@/theme/color/oklch';
import type { Ramp } from '@/theme/palette';

/**
 * One width for every state: a stripe that widens with priority and narrows
 * once done reads as the card changing shape rather than meaning.
 */
export const STRIPE_WIDTH = 4;

export interface CardState {
  priority: Priority;
  mark: MarkOutcome | null;
  isNow: boolean;
}

export interface CardStyle {
  background: string;
  borderColor: string;
  borderWidth: number;
  /** Null for no glow; otherwise the shadow colour lifting the card off the page. */
  glow: string | null;
  opacity: number;
  struck: boolean;
  /** The symbol after the title that says why the card looks the way it does. */
  badge: string | null;
}

/**
 * How a card reads at a glance. A finished card steps back, an important one
 * steps forward, and the one happening now carries the live progress.
 */
export function cardStyle(ramp: Ramp, { priority, mark, isNow }: CardState): CardStyle {
  if (mark) {
    return {
      background: ramp.soft,
      borderColor: ramp.border,
      borderWidth: 1,
      glow: null,
      opacity: mark === 'done' ? 0.55 : 0.45,
      struck: true,
      // Done already shows as the filled tick on the card; only a skip needs saying.
      badge: mark === 'done' ? null : 'arrow.uturn.forward.circle',
    };
  }

  const high = priority === 'high';
  return {
    background: high ? withAlpha(ramp.base, 0.2) : ramp.soft,
    borderColor: high || isNow ? ramp.base : ramp.border,
    borderWidth: high ? 1.5 : 1,
    glow: high || isNow ? ramp.base : null,
    opacity: 1,
    struck: false,
    badge: high ? 'flag.fill' : null,
  };
}
