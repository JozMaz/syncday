import { AGAINST, people } from './api/format';
import type { Stats } from './api/types';
import { modelLabel } from './devices';
import { funnelSteps, steepestDrop } from './funnel';
import type { IconName } from '@/components/icons';

export type InsightTone = 'up' | 'down' | 'info' | 'warn';

export interface Insight {
  key: string;
  tone: InsightTone;
  icon: IconName;
  text: string;
}

const PERCENT = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 0 });
const pct = (part: number, whole: number) => `${PERCENT.format(whole ? (part / whole) * 100 : 0)} %`;

/** A few plain sentences worth noticing in the numbers, the most telling first. */
export function insights(stats: Stats, online: number | null): Insight[] {
  const { users, plans, devices, range } = stats;
  const found: Insight[] = [];

  if (online) {
    found.push({ key: 'online', tone: 'up', icon: 'pulse', text: `Teď v appce: ${people(online)}` });
  }

  const { current, previous } = users.signups;
  if (previous > 0 && current !== previous) {
    const rise = current > previous;
    found.push({
      key: 'signups',
      tone: rise ? 'up' : 'down',
      icon: rise ? 'up' : 'down',
      text: `Registrace ${rise ? '+' : '−'}${pct(Math.abs(current - previous), previous)} ${AGAINST[range.days]}`,
    });
  } else if (current > 0 && previous === 0) {
    found.push({ key: 'signups', tone: 'up', icon: 'up', text: `Nové registrace: ${current}, předtím žádné` });
  }

  if (users.total > 0) {
    found.push({
      key: 'today',
      tone: 'info',
      icon: 'sun',
      text: `Dnes appku otevřelo ${users.active.day} z ${users.total} (${pct(users.active.day, users.total)})`,
    });
  }

  const drop = steepestDrop(funnelSteps(stats));
  if (drop && drop.share >= 0.3) {
    found.push({ key: 'drop', tone: 'warn', icon: 'funnel', text: `Nejvíc lidí odpadá mezi „${drop.from}“ a „${drop.to}“ (−${pct(drop.share, 1)})` });
  }

  const [topModel] = Object.entries(devices.models).sort(([, a], [, b]) => b - a);
  if (topModel && devices.people > 1) {
    found.push({ key: 'phone', tone: 'info', icon: 'phone', text: `Nejčastější telefon: ${modelLabel(topModel[0])} (${pct(topModel[1], devices.people)})` });
  }

  const trials = plans.bySource.trial ?? 0;
  if (trials > 0) found.push({ key: 'trials', tone: 'info', icon: 'gift', text: `Zkouší Pro: ${people(trials)}` });

  return found.slice(0, 5);
}
