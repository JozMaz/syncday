import { fullName, profileColour } from '@syncday/core';
import type { UserRow } from '../db/schema';

export function fullNameOf(user: Pick<UserRow, 'firstName' | 'lastName'>): string | null {
  return fullName(user);
}

/**
 * The slice of another account that other members are allowed to see. The
 * address goes out only for someone who has not set a name, since the app has
 * nothing else to label them with; everyone else is known by their name.
 */
export function toProfile(user: UserRow) {
  return {
    id: user.id,
    email: fullNameOf(user) ? null : user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    avatarUrl: user.avatarUrl,
    // Resolved here so every client draws the same disc for the same person.
    color: profileColour(user),
    updatedAt: user.updatedAt.toISOString(),
  };
}
