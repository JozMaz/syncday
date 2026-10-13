export type PlanSource = 'store' | 'trial' | 'promo';

export const PROMO_DURATIONS = ['weekly', 'monthly', 'three_month', 'yearly', 'lifetime'] as const;
export type PromoDuration = (typeof PROMO_DURATIONS)[number];

export interface RevenueMetric {
  id: string;
  name: string;
  value: number;
  unit: string;
}

export interface Stats {
  users: {
    total: number;
    newLast30Days: number;
    active: { day: number; week: number; month: number };
    signups: { day: string; count: number }[];
    accountTypes: Record<string, number>;
    signInMethods: Record<string, number>;
    platforms: Record<string, number>;
  };
  pro: { total: number; bySource: Record<string, number> };
  usage: { groups: number; habits: number; peopleWithHabits: number; focusMinutesLast30Days: number };
  revenue: RevenueMetric[] | null;
}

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
}

export interface UserPage {
  users: AdminUser[];
  nextCursor: string | null;
}

export interface UserDetail extends AdminUser {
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
