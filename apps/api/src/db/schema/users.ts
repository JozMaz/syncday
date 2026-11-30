import type { AccountType, ColorKey, Plan } from '@syncday/core';
import { sql } from 'drizzle-orm';
import { boolean, index, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

export type PlanSource = 'store' | 'trial' | 'promo';

export const users = pgTable(
  'users',
  {
    id: text('id').primaryKey(),
    email: text('email'),
    appleSub: text('apple_sub'),
    googleSub: text('google_sub'),
    firstName: text('first_name'),
    lastName: text('last_name'),
    avatarUrl: text('avatar_url'),
    /** Null until they pick one; the app derives a stable default from the id. */
    color: text('color').$type<ColorKey>(),
    /** Null for an account that only ever signs in through Apple or Google. */
    passwordHash: text('password_hash'),
    /**
     * Apple and Google vouch for the address; one typed into a form is only a
     * claim. Invitations are matched by address, so this gates accepting one.
     */
    emailVerified: boolean('email_verified').notNull().default(false),
    /**
     * Set once the person has been through the profile step. Null means they
     * have an account but have not chosen a name or a photo yet.
     */
    onboardedAt: timestamp('onboarded_at', { withTimezone: true }),
    plan: text('plan').$type<Plan>().notNull().default('free'),
    /** When the current Pro entitlement lapses; null for free or a lifetime purchase. */
    planExpiresAt: timestamp('plan_expires_at', { withTimezone: true }),
    /** How Pro was got: bought, on a free trial, or granted from the admin. Null when free. */
    planSource: text('plan_source').$type<PlanSource>(),
    /** Only an admin reaches the admin API; nothing in the app reads it. */
    role: text('role').$type<'user' | 'admin'>().notNull().default('user'),
    /** Last sync, kept to the hour, for the active-user counts. */
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }),
    /** A tester's or reviewer's account: it works as any other, but the admin's numbers leave it out. */
    excludedFromStats: boolean('excluded_from_stats').notNull().default(false),
    /** How they said they will use the app; null until they have chosen. */
    accountType: text('account_type').$type<AccountType>(),
    /**
     * Set when the person deleted their account. The row stays, stripped of
     * everything that identifies them, so rows they once shared still resolve
     * to "Someone" and other members' devices learn what went with them.
     */
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('users_apple_sub_idx').on(table.appleSub),
    uniqueIndex('users_google_sub_idx').on(table.googleSub),
    uniqueIndex('users_email_lower_idx').on(sql`lower(${table.email})`),
    index('users_email_idx').on(table.email),
  ],
);

export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    familyId: text('family_id').notNull(),
    deviceId: text('device_id'),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    /** Set when it was replaced without ever being used; see `claimRefreshToken`. */
    supersededAt: timestamp('superseded_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('sessions_token_hash_idx').on(table.tokenHash),
    index('sessions_user_idx').on(table.userId),
    index('sessions_family_idx').on(table.familyId),
  ],
);

export type UserRow = typeof users.$inferSelect;
export type SessionRow = typeof sessions.$inferSelect;

export type EmailTokenKind = 'verify' | 'reset' | 'email';

/**
 * One-shot links sent by email. Only the hash is stored, the way refresh tokens
 * are: a database leak must not let anyone verify an address or take an account
 * over.
 */
export const emailTokens = pgTable(
  'email_tokens',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: text('kind').$type<EmailTokenKind>().notNull(),
    tokenHash: text('token_hash').notNull(),
    /** For a change of address: the new one, which only takes over once the link is opened. */
    newEmail: text('new_email'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('email_tokens_hash_idx').on(table.tokenHash),
    index('email_tokens_user_idx').on(table.userId, table.kind),
  ],
);

export type EmailTokenRow = typeof emailTokens.$inferSelect;
