import { sql, type SQL } from 'drizzle-orm';
import type { Database } from '../db/client';
import { rowsOf } from './health';

/**
 * Thin calls into the capped-write functions of migration 0025. Each one is a
 * single statement, so the cap holds under concurrent requests even on Neon's
 * HTTP driver, which cannot hold a transaction open across round trips.
 */
async function outcomeOf<T extends string>(db: Database, query: SQL): Promise<T> {
  const [row] = rowsOf<{ outcome: T }>(await db.execute(query));
  if (!row) throw new Error('Capped write returned nothing');
  return row.outcome;
}

export interface NewGroup {
  groupId: string;
  memberId: string;
  name: string;
  ownerId: string;
  /** Null when the plan has no limit. */
  maxOwned: number | null;
}

export const insertGroup = (db: Database, input: NewGroup) =>
  outcomeOf<'created' | 'limit' | 'gone'>(
    db,
    sql`select syncday_create_group(${input.groupId}::text, ${input.name}::text, ${input.ownerId}::text, ${input.memberId}::text, ${input.maxOwned}::int) as outcome`,
  );

export interface NewMember {
  memberId: string;
  groupId: string;
  userId: string;
  role: string;
  maxMembers: number;
}

/** `present` when they were already in, which takes no seat. */
export const insertMember = (db: Database, input: NewMember) =>
  outcomeOf<'joined' | 'present' | 'full' | 'gone'>(
    db,
    sql`select syncday_join_group(${input.memberId}::text, ${input.groupId}::text, ${input.userId}::text, ${input.role}::text, ${input.maxMembers}::int) as outcome`,
  );

export interface NewInvite {
  inviteId: string;
  groupId: string;
  email: string;
  role: string;
  tokenHash: string;
  senderId: string;
  expiresAt: Date;
  maxMembers: number;
  senderDaily: number;
  recipientDaily: number;
}

/** Replaces any pending invitation to the same address in the group. */
export const insertInvite = (db: Database, input: NewInvite) =>
  outcomeOf<'issued' | 'full' | 'sender_limit' | 'recipient_limit'>(
    db,
    sql`select syncday_issue_invite(
      ${input.inviteId}::text, ${input.groupId}::text, ${input.email}::text, ${input.role}::text,
      ${input.tokenHash}::text, ${input.senderId}::text, ${input.expiresAt.toISOString()}::timestamptz,
      ${input.maxMembers}::int, ${input.senderDaily}::int, ${input.recipientDaily}::int
    ) as outcome`,
  );
