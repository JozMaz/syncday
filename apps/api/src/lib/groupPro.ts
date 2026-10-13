import type { GroupRow } from '../db/schema';
import type { Database } from '../db/client';
import { limitReached } from './errors';
import { planOf } from './groupLimits';
import { isPro } from '@syncday/core';

/** Team features ride on the owner's plan, so every member gets them. */
export async function requireGroupPro(db: Database, group: GroupRow) {
  if (!isPro(await planOf(db, group.ownerId))) {
    throw limitReached('pro_required', 'This is part of Pro for groups.');
  }
}
