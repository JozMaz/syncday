import type { Plan } from '@scheduler/core';
import { kv } from '@/storage/kv';

const PLAN_KEY = 'entitlement.plan';

export function readCachedPlan(): Plan | null {
  const raw = kv.get(PLAN_KEY);
  return raw === 'pro' || raw === 'free' ? raw : null;
}

export function writeCachedPlan(plan: Plan) {
  kv.set(PLAN_KEY, plan);
}
