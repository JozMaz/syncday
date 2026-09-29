import type { HabitUnit } from './habit';

function trimmed(value: number): string {
  return String(Math.round(value * 100) / 100);
}

export function formatAmount(amount: number, unit: HabitUnit): string {
  switch (unit) {
    case 'ml':
      return amount >= 1000 ? `${trimmed(amount / 1000)} L` : `${amount} ml`;
    case 'steps':
      return `${amount} steps`;
    case 'min':
      return `${amount} min`;
    case 'pages':
      return `${amount} pages`;
    case 'times':
      return `${amount}×`;
  }
}

/** The label on a quick-log button or a notification action. */
export function formatStep(step: number, unit: HabitUnit): string {
  return `+${formatAmount(step, unit)}`;
}
