import type { SymbolName, WidgetTone } from './types';

export type TimerSlot = 'focus' | 'event';

/** Epoch milliseconds: props cross into the extension as JSON. */
export interface TimerActivityProps {
  title: string;
  /** Small line above the title, e.g. "FOCUS · 2 OF 4" or "NOW". */
  label: string;
  symbol: SymbolName;
  tone: WidgetTone;
  startsAt: number;
  endsAt: number;
  /** Shown instead of the running clock while paused. */
  pausedLabel: string | null;
}
