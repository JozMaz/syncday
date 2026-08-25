import { fullName } from '@scheduler/core';
import type { UserRow } from '../db/schema';

export function fullNameOf(user: Pick<UserRow, 'firstName' | 'lastName'>): string | null {
  return fullName(user);
}

/** The slice of another account that other members are allowed to see. */
export function toProfile(user: UserRow) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    avatarUrl: user.avatarUrl,
    updatedAt: user.updatedAt.toISOString(),
  };
}
