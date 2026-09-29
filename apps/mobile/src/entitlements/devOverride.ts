import type { Plan } from '@scheduler/core';

/** Lets a dev build try every premium screen without a sandbox purchase. */
export function devPlanOverride(): Plan | null {
  if (!__DEV__) return null;
  return process.env.EXPO_PUBLIC_FORCE_PRO === '1' ? 'pro' : null;
}
