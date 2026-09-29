import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { boolean } from './columns';
import type { ColorKey, EventPolicy, GroupRole, Plan } from '@scheduler/core';
import { mirrorColumns } from './columns';

export const groups = sqliteTable('groups', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  ownerId: text('owner_id').notNull(),
  eventPolicy: text('event_policy').$type<EventPolicy>().notNull().default('everyone'),
  ownerPlan: text('owner_plan').$type<Plan>().notNull().default('free'),
  workFrom: integer('work_from'),
  workTo: integer('work_to'),
  ...mirrorColumns,
});

export const groupMembers = sqliteTable(
  'group_members',
  {
    id: text('id').primaryKey(),
    groupId: text('group_id').notNull(),
    userId: text('user_id').notNull(),
    role: text('role').$type<GroupRole>().notNull().default('member'),
    shareBusy: boolean('share_busy'),
    ...mirrorColumns,
  },
  (table) => [
    uniqueIndex('group_members_unique_idx').on(table.groupId, table.userId),
    index('group_members_group_idx').on(table.groupId),
  ],
);

/** Just enough of the other people in a group to draw a name and an avatar. */
export const profiles = sqliteTable('profiles', {
  id: text('id').primaryKey(),
  email: text('email'),
  firstName: text('first_name'),
  lastName: text('last_name'),
  avatarUrl: text('avatar_url'),
  color: text('color').$type<ColorKey>(),
  updatedAt: text('updated_at').notNull(),
});

export type GroupRow = typeof groups.$inferSelect;
export type GroupMemberRow = typeof groupMembers.$inferSelect;
export type ProfileRow = typeof profiles.$inferSelect;
