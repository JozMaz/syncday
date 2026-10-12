import { and, inArray, sql } from 'drizzle-orm';
import { adminAudit } from '../../db/schema';

export const PROMO_ACTIONS = ['promo.grant', 'promo.revoke'];

/** What the admin lists as Pro handed out or taken back; views and failed attempts stay in the table only. */
export const promoHistory = and(
  inArray(adminAudit.action, PROMO_ACTIONS),
  sql`coalesce(${adminAudit.details}->>'outcome', 'ok') <> 'failed'`,
);
