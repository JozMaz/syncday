import { index, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { users } from './users';

export const FEEDBACK_KINDS = ['idea', 'problem', 'other'] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];
export type FeedbackStatus = 'new' | 'done';

/** What the app says about itself when it sends a message, so a problem can be placed. */
export interface FeedbackContext {
  appVersion?: string;
  osVersion?: string;
  device?: string;
  language?: string;
  plan?: string;
}

/** Ideas and problems sent from Settings, read in the admin. */
export const feedback = pgTable(
  'feedback',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
    kind: text('kind').$type<FeedbackKind>().notNull(),
    message: text('message').notNull(),
    context: jsonb('context').$type<FeedbackContext>(),
    status: text('status').$type<FeedbackStatus>().notNull().default('new'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('feedback_created_idx').on(table.createdAt), index('feedback_user_idx').on(table.userId)],
);
