import type { Plan } from '@scheduler/core';
import { readCachedPlan } from './cache';
import { devPlanOverride } from './devOverride';

/** The plan outside React, e.g. in a background task planning notifications. */
export function currentPlan(): Plan {
  return devPlanOverride() ?? readCachedPlan() ?? 'free';
}
