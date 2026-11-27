import { count, desc, eq } from 'drizzle-orm';
import type { Database } from '../../db/client';
import { feedback, users, type FeedbackStatus } from '../../db/schema';

export const FEEDBACK_FILTERS = ['new', 'done', 'all'] as const;
export type FeedbackFilter = (typeof FEEDBACK_FILTERS)[number];

/** The newest messages first, with who sent them, and how many wait in each state. */
export async function listFeedback(db: Database, filter: FeedbackFilter) {
  const where = filter === 'all' ? undefined : eq(feedback.status, filter);
  const [rows, counts] = await Promise.all([
    db
      .select({
        id: feedback.id,
        kind: feedback.kind,
        message: feedback.message,
        context: feedback.context,
        status: feedback.status,
        createdAt: feedback.createdAt,
        userId: feedback.userId,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
      })
      .from(feedback)
      .leftJoin(users, eq(users.id, feedback.userId))
      .where(where)
      .orderBy(desc(feedback.createdAt))
      .limit(200),
    db.select({ status: feedback.status, n: count() }).from(feedback).groupBy(feedback.status),
  ]);

  const tally = Object.fromEntries(counts.map((row) => [row.status, row.n]));
  return {
    items: rows.map(({ firstName, lastName, ...row }) => ({
      ...row,
      name: [firstName, lastName].filter(Boolean).join(' ') || null,
    })),
    counts: { new: tally.new ?? 0, done: tally.done ?? 0 },
  };
}

/** False when there is no such message. */
export async function setFeedbackStatus(db: Database, id: string, status: FeedbackStatus): Promise<boolean> {
  const updated = await db.update(feedback).set({ status }).where(eq(feedback.id, id)).returning({ id: feedback.id });
  return updated.length > 0;
}
