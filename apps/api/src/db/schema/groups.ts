import {
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import type { EventPolicy, GroupRole, InviteStatus } from '@syncday/core';
import { syncColumns } from './columns';
import { users } from './users';

/**
 * Groups, membership and invitations are server-owned: they arrive on the
 * client through pull but never go back out through push, so no device can
 * write itself into a group or hand itself a role.
 */
export const groups = pgTable(
  'groups',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    eventPolicy: text('event_policy').$type<EventPolicy>().notNull().default('everyone'),
    /** Working hours, minutes of the day; group reminders stay quiet outside them. */
    workFrom: integer('work_from'),
    workTo: integer('work_to'),
    ...syncColumns,
  },
  (table) => [index('groups_owner_idx').on(table.ownerId)],
);

export const groupMembers = pgTable(
  'group_members',
  {
    id: text('id').primaryKey(),
    groupId: text('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: text('role').$type<GroupRole>().notNull().default('member'),
    /** Lets the group see when this member is busy with their own plans, never what. */
    shareBusy: boolean('share_busy').notNull().default(false),
    ...syncColumns,
  },
  (table) => [
    uniqueIndex('group_members_unique_idx').on(table.groupId, table.userId),
    index('group_members_user_idx').on(table.userId),
  ],
);

export const groupInvites = pgTable(
  'group_invites',
  {
    id: text('id').primaryKey(),
    groupId: text('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    role: text('role').$type<GroupRole>().notNull().default('member'),
    // Only the hash is kept, so a database leak cannot be used to join groups.
    tokenHash: text('token_hash').notNull(),
    invitedBy: text('invited_by')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: text('status').$type<InviteStatus>().notNull().default('pending'),
    acceptedBy: text('accepted_by').references(() => users.id, { onDelete: 'set null' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    ...syncColumns,
  },
  (table) => [
    uniqueIndex('group_invites_token_idx').on(table.tokenHash),
    index('group_invites_email_idx').on(table.email, table.createdAt),
    index('group_invites_sender_idx').on(table.invitedBy, table.createdAt),
    index('group_invites_group_idx').on(table.groupId),
  ],
);

/** When someone was last pushed about an invitation to a group, so a resend cannot buzz them again. */
export const invitePushes = pgTable(
  'invite_pushes',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    groupId: text('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    pushedAt: timestamp('pushed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.groupId] })],
);

export type GroupRow = typeof groups.$inferSelect;
export type GroupMemberRow = typeof groupMembers.$inferSelect;
export type GroupInviteRow = typeof groupInvites.$inferSelect;
