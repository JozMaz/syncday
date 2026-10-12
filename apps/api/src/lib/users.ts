import { normaliseEmail } from '@syncday/core';
import { sql } from 'drizzle-orm';
import { users } from '../db/schema';

/** Case-insensitive, because an address typed into a form is not a password. */
export const byEmail = (email: string) => sql`lower(${users.email}) = ${normaliseEmail(email)}`;
