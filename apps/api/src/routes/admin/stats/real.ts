import { eq, inArray } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import type { Database } from '../../../db/client';
import { users } from '../../../db/schema';

/** An account the numbers count: anyone but a tester or a reviewer. */
export const notTester = eq(users.excludedFromStats, false);

/** Rows that belong to an account the numbers count. */
export const ofRealPeople = (db: Database, column: AnyPgColumn) =>
  inArray(column, db.select({ id: users.id }).from(users).where(notTester));
