export type PlanSource = 'store' | 'trial' | 'promo';

export const PROMO_DURATIONS = ['weekly', 'monthly', 'three_month', 'yearly', 'lifetime'] as const;
export type PromoDuration = (typeof PROMO_DURATIONS)[number];

export const STAT_RANGES = [7, 30, 90, 365] as const;
export type StatRange = (typeof STAT_RANGES)[number];

export interface RevenueMetric {
  id: string;
  name: string;
  value: number;
  unit: string;
}

export interface RevenuePoint {
  start: string;
  value: number;
  incomplete: boolean;
}

export type RevenueChart = 'revenue' | 'mrr' | 'actives' | 'trials';

export interface DayPoint {
  day: string;
  signups: number;
  total: number;
  active: number;
  events: number;
  focusMinutes: number;
  groups: number;
}

export interface Stats {
  range: { days: StatRange; from: string; to: string; activitySince: string | null };
  users: {
    total: number;
    onboarded: number;
    signups: { current: number; previous: number };
    active: { day: number; week: number; month: number };
    accountTypes: Record<string, number>;
    signInMethods: Record<string, number>;
    platforms: Record<string, number>;
    /** Testers' and reviewers' accounts, left out of every number. */
    testers: number;
  };
  plans: {
    total: number;
    byPlan: Record<string, number>;
    bySource: Record<string, number>;
    paidByPlan: Record<string, number>;
  };
  usage: {
    groups: number;
    groupMembers: number;
    habits: number;
    peopleWithHabits: number;
    events: number;
    peopleWithEvents: number;
  };
  series: DayPoint[];
  /** Each counted person once, by the phone they used last: `platform|model` and `platform|major`. */
  devices: { people: number; models: Record<string, number>; systems: Record<string, number> };
  revenue: { currency: string; metrics: RevenueMetric[]; charts: Record<RevenueChart, RevenuePoint[] | null> } | null;
}

/** A phone as the app describes itself; `model` stays empty until the person's build names it. */
export interface AdminDevice {
  platform: string;
  model: string;
  osVersion: string | null;
  appVersion: string | null;
  appBuild: string | null;
  lastSeenAt: string;
}

export const USER_SORTS = ['joined', 'seen'] as const;
export type UserSort = (typeof USER_SORTS)[number];

export interface AdminUser {
  id: string;
  email: string | null;
  name: string | null;
  signInMethod: 'apple' | 'google' | 'email';
  accountType: string | null;
  plan: 'free' | 'pro' | 'team';
  planSource: PlanSource | null;
  planExpiresAt: string | null;
  role: 'user' | 'admin';
  groups: number;
  createdAt: string;
  lastSeenAt: string | null;
  /** The phone they used last. */
  device: AdminDevice | null;
  countedInStats: boolean;
}

export interface UserPage {
  users: AdminUser[];
  nextCursor: string | null;
}

export interface UserDetail extends AdminUser {
  devices: AdminDevice[];
  usage: { ownedGroups: number; events: number; habits: number; focusMinutes: number; platforms: string[] };
  history: { action: string; details: Record<string, unknown> | null; createdAt: string }[];
}

export interface Promos {
  active: { id: string; email: string | null; name: string | null; planExpiresAt: string | null }[];
  history: {
    action: string;
    details: Record<string, unknown> | null;
    createdAt: string;
    adminEmail: string | null;
    targetId: string | null;
    targetEmail: string | null;
  }[];
}

export type FeedbackKind = 'idea' | 'problem' | 'other';
export type FeedbackStatus = 'new' | 'done';
export type FeedbackFilter = FeedbackStatus | 'all';

export interface FeedbackItem {
  id: string;
  kind: FeedbackKind;
  message: string;
  context: { appVersion?: string; osVersion?: string; device?: string; language?: string; plan?: string } | null;
  status: FeedbackStatus;
  createdAt: string;
  userId: string | null;
  email: string | null;
  name: string | null;
}

export interface FeedbackPage {
  items: FeedbackItem[];
  counts: { new: number; done: number };
}

export type NudgeLanguage = 'cs' | 'en' | 'pl';
export type Localized = Record<NudgeLanguage, string>;

export interface NudgeMessage {
  title: Localized;
  body: Localized;
}

/** The morning notification for a day with nothing planned. */
export interface EmptyDayNudge {
  enabled: boolean;
  /** Minute of the day, in each person's own time zone. */
  minute: number;
  /** Bit n for weekday n, Sunday being 0. */
  weekdays: number;
  messages: NudgeMessage[];
}

/** The parts of an event reminder the admin can reword. */
export type ReminderPart = 'title' | 'countdown' | 'other' | 'alongside' | 'next';

/** Each part a template per language; empty keeps the app's own words. */
export type EventReminderTexts = Record<ReminderPart, Localized>;
