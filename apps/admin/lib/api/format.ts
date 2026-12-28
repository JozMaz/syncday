import { deviceName } from '../devices';
import type { AdminUser, FeedbackItem, FeedbackKind, PromoDuration, StatRange } from './types';

const DATE = new Intl.DateTimeFormat('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' });
const DATE_TIME = new Intl.DateTimeFormat('cs-CZ', { dateStyle: 'short', timeStyle: 'short' });
const EXACT = new Intl.DateTimeFormat('cs-CZ', { weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const TIME = new Intl.DateTimeFormat('cs-CZ', { hour: 'numeric', minute: '2-digit' });

export const formatDate = (iso: string | null) => (iso ? DATE.format(new Date(iso)) : '—');
export const formatDateTime = (iso: string | null) => (iso ? DATE_TIME.format(new Date(iso)) : '—');
/** For a tooltip: "po 28. 12. 2026 19:32". */
export const formatExact = (iso: string | null) => (iso ? EXACT.format(new Date(iso)) : '');

const MINUTE = 60_000;
const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);

/** Someone counts as in the app for five minutes after their last pull. */
export const ONLINE_FOR = 5 * MINUTE;
export const isOnline = (iso: string | null, now = Date.now()) => iso !== null && now - new Date(iso).getTime() < ONLINE_FOR;

/** To the minute for the first hours, then the clock time, then whole days. */
export function relative(iso: string | null, now = Date.now()): string {
  if (!iso) return 'nikdy';
  const at = new Date(iso).getTime();
  const minutes = Math.max(0, Math.floor((now - at) / MINUTE));
  if (minutes < 1) return 'právě teď';
  if (minutes < 60) return `před ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 6) return minutes % 60 ? `před ${hours} h ${minutes % 60} min` : `před ${hours} h`;
  const days = Math.round((startOfDay(now) - startOfDay(at)) / 86_400_000);
  if (days === 0) return `dnes v ${TIME.format(at)}`;
  if (days === 1) return `včera v ${TIME.format(at)}`;
  if (days < 7) return `před ${days} dny`;
  return formatDate(iso);
}

/** "dnes", "včera", "před 3 dny": how long ago a day was, by the calendar. */
export function daysAgo(iso: string, now = Date.now()): string {
  const days = Math.round((startOfDay(now) - startOfDay(new Date(iso).getTime())) / 86_400_000);
  if (days <= 0) return 'dnes';
  if (days === 1) return 'včera';
  return `před ${days} dny`;
}

/** "1 člověk", "3 lidé", "12 lidí". */
export function people(count: number): string {
  const word = count === 1 ? 'člověk' : count >= 2 && count <= 4 ? 'lidé' : 'lidí';
  return `${count} ${word}`;
}

export const SOURCE_LABEL = { store: 'Zaplaceno', trial: 'Trial', promo: 'Zdarma od adminu' } as const;

/** For tallies, where a plan with no recorded source shows too. */
export const SOURCE_TALLY_LABEL: Record<string, string> = { ...SOURCE_LABEL, unknown: 'Bez zdroje' };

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

export const FEEDBACK_KIND_LABEL: Record<FeedbackKind, string> = { idea: 'Nápad', problem: 'Problém', other: 'Jiné' };

/** What the app said about itself, on one line: version, system, device, language and plan. */
export function feedbackContext(context: FeedbackItem['context']): string[] {
  if (!context) return [];
  const { appVersion, osVersion, device, language, plan } = context;
  const system = osVersion && (/^[a-z]/i.test(osVersion) ? osVersion : `iOS ${osVersion}`);
  return [
    appVersion && `verze ${appVersion}`,
    system,
    device && deviceName(/android/i.test(appVersion ?? '') ? 'android' : 'ios', device),
    language?.toUpperCase(),
    plan && `tarif ${plan}`,
  ].filter((part): part is string => Boolean(part));
}

const pad = (value: number) => String(value).padStart(2, '0');

/** A minute of the day as the 24-hour time a time field shows. */
export const minuteToTime = (minute: number) => `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;

export function timeToMinute(time: string): number | null {
  const [hours, minutes] = time.split(':').map(Number);
  if (hours === undefined || minutes === undefined || Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return hours * 60 + minutes;
}
