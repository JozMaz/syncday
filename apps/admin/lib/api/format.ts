import type { AdminUser, FeedbackItem, FeedbackKind, PromoDuration, StatRange } from './types';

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

export const RANGE_LABEL: Record<StatRange, string> = { 7: '7 dní', 30: '30 dní', 90: '90 dní', 365: 'Rok' };

export const IN_RANGE: Record<StatRange, string> = { 7: 'za 7 dní', 30: 'za 30 dní', 90: 'za 90 dní', 365: 'za rok' };

export const AGAINST: Record<StatRange, string> = {
  7: 'oproti předchozím 7 dnům',
  30: 'oproti předchozím 30 dnům',
  90: 'oproti předchozím 90 dnům',
  365: 'oproti předchozímu roku',
};

export const PLAN_LABEL = { pro: 'Pro', team: 'Team' } as const;

export const ACCOUNT_LABEL = {
  personal: 'Osobní',
  family: 'Rodina',
  business: 'Tým',
  group: 'Skupina',
  unknown: 'Nevybráno',
} as const;

export const PLATFORM_LABEL = { ios: 'iOS' } as const;

export const FEEDBACK_KIND_LABEL: Record<FeedbackKind, string> = { idea: 'Nápad', problem: 'Problém', other: 'Jiné' };

/** What the app said about itself, on one line: version, iOS, device, language and plan. */
export function feedbackContext(context: FeedbackItem['context']): string {
  if (!context) return '';
  const { appVersion, osVersion, device, language, plan } = context;
  return [
    appVersion && `verze ${appVersion}`,
    osVersion && `iOS ${osVersion}`,
    device,
    language,
    plan && `tarif ${plan}`,
  ]
    .filter(Boolean)
    .join(' · ');
}

const pad = (value: number) => String(value).padStart(2, '0');

/** A minute of the day as the 24-hour time a time field shows. */
export const minuteToTime = (minute: number) => `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;

export function timeToMinute(time: string): number | null {
  const [hours, minutes] = time.split(':').map(Number);
  if (hours === undefined || minutes === undefined || Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return hours * 60 + minutes;
}
