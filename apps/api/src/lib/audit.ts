import { newId } from '@scheduler/core';
import type { Database } from '../db/client';
import { adminAudit } from '../db/schema';

export async function recordAdminAction(
  db: Database,
  adminId: string,
  action: string,
  targetUserId: string | null,
  details: Record<string, unknown> = {},
) {
  await db.insert(adminAudit).values({ id: newId(), adminId, action, targetUserId, details });
}
