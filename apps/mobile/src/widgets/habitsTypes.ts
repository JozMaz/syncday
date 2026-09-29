import type { SymbolName, WidgetTone } from './types';

export interface HabitWidgetItem {
  name: string;
  symbol: SymbolName;
  tone: WidgetTone;
  progress: number;
  amount: string;
  streak: number;
}

export interface HabitsWidgetProps {
  habits: HabitWidgetItem[];
  /** A widget cannot check a subscription, so the app tells it. */
  locked: boolean;
  message: string;
}
