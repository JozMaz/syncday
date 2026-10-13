import { aliasedTable, and, desc, eq, gt, isNull, or, sql, inArray } from 'drizzle-orm';
import type { Database } from '../../db/client';
import { adminAudit, users } from '../../db/schema';
import { promoHistory } from './history';

/** Everyone on Pro that was handed out rather than bought, and what was given to whom. */
export async function listPromos(db: Database) {
  const admin = aliasedTable(users, 'admin');
  const target = aliasedTable(users, 'target');

  const [active, history] = await Promise.all([
    db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        planExpiresAt: users.planExpiresAt,
      })
      .from(users)
      .where(
        and(
          inArray(users.plan, ['pro', 'team']),
          eq(users.planSource, 'promo'),
          or(isNull(users.planExpiresAt), gt(users.planExpiresAt, sql`now()`)),
        ),
      )
      .orderBy(users.planExpiresAt),
    db
      .select({
        action: adminAudit.action,
        details: adminAudit.details,
        createdAt: adminAudit.createdAt,
        adminEmail: admin.email,
        targetId: target.id,
        targetEmail: target.email,
      })
      .from(adminAudit)
      .leftJoin(admin, eq(admin.id, adminAudit.adminId))
      .leftJoin(target, eq(target.id, adminAudit.targetUserId))
      .where(promoHistory)
      .orderBy(desc(adminAudit.createdAt))
      .limit(100),
  ]);

  return {
    active: active.map(({ firstName, lastName, ...rest }) => ({
      ...rest,
      name: [firstName, lastName].filter(Boolean).join(' ') || null,
    })),
    history,
  };
}
