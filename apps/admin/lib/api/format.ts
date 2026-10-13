import type { AdminUser, PromoDuration } from './types';

const DATE = new Intl.DateTimeFormat('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' });
const DATE_TIME = new Intl.DateTimeFormat('cs-CZ', { dateStyle: 'short', timeStyle: 'short' });

export const formatDate = (iso: string | null) => (iso ? DATE.format(new Date(iso)) : '—');
export const formatDateTime = (iso: string | null) => (iso ? DATE_TIME.format(new Date(iso)) : '—');

export function relative(iso: string | null): string {
  if (!iso) return 'nikdy';
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 60) return 'před chvílí';
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `před ${hours} h`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'včera' : `před ${days} dny`;
}

export const SOURCE_LABEL = { store: 'Zaplaceno', trial: 'Trial', promo: 'Zdarma od adminu' } as const;

export const SIGN_IN_LABEL = { apple: 'Apple', google: 'Google', email: 'E-mail' } as const;

export const DURATION_LABEL: Record<PromoDuration, string> = {
  weekly: 'Týden',
  monthly: 'Měsíc',
  three_month: '3 měsíce',
  yearly: 'Rok',
  lifetime: 'Navždy',
};

export function planLabel(user: Pick<AdminUser, 'plan' | 'planSource'>): string {
  if (user.plan === 'free') return 'Free';
  const name = user.plan === 'team' ? 'Team' : 'Pro';
  return user.planSource ? `${name} · ${SOURCE_LABEL[user.planSource]}` : name;
}
