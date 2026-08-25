import type { Id, SyncMeta } from '../domain/common';

/**
 * A member's standing in a group. `owner` is the person who created it and can
 * always do everything; `editor` is someone the owner has singled out; `member`
 * is everyone else.
 */
export type GroupRole = 'owner' | 'editor' | 'member';

export const GROUP_ROLES: readonly GroupRole[] = ['owner', 'editor', 'member'];

/**
 * Who the group lets add and change events. Deliberately a group-wide setting
 * rather than a per-event one: a shared calendar where each event has its own
 * rules is impossible to reason about.
 */
export type EventPolicy = 'owner' | 'editors' | 'everyone';

export const EVENT_POLICIES: readonly EventPolicy[] = ['owner', 'editors', 'everyone'];

export interface Group extends SyncMeta {
  id: Id;
  name: string;
  ownerId: Id;
  eventPolicy: EventPolicy;
}

export interface GroupMember extends SyncMeta {
  id: Id;
  groupId: Id;
  userId: Id;
  role: GroupRole;
}

export type InviteStatus = 'pending' | 'accepted' | 'revoked';

/** What the invited person sees before they decide; never carries the token. */
export interface GroupInvite {
  id: Id;
  groupId: Id;
  groupName: string;
  email: string;
  invitedByName: string | null;
  role: GroupRole;
  status: InviteStatus;
  expiresAt: string;
  createdAt: string;
}

/** The part of another person the app ever needs to draw. */
export interface Profile {
  id: Id;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  updatedAt: string;
}

export function fullName(profile: Pick<Profile, 'firstName' | 'lastName'>): string | null {
  const parts = [profile.firstName, profile.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : null;
}

/** Falls back through name, then email, so a row never renders as blank. */
export function displayName(profile: Profile | undefined): string {
  if (!profile) return 'Someone';
  return fullName(profile) ?? profile.email ?? 'Someone';
}

export function initials(profile: Profile | undefined): string {
  if (!profile) return '?';
  const name = fullName(profile);
  if (name) {
    return name
      .split(' ')
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }
  return profile.email?.[0]?.toUpperCase() ?? '?';
}
