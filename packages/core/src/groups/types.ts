import { COLOR_KEYS, type ColorKey, type Id, type SyncMeta } from '../domain/common';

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
  /** Null until they pick one; `profileColour` fills in a stable default. */
  color: ColorKey | null;
  updatedAt: string;
}

/**
 * A colour for someone who has never chosen one, derived from their id so it is
 * the same on every device and every account gets a different one without
 * anything being stored. FNV-1a because it spreads short strings evenly, which
 * sequential ids are.
 */
export function defaultProfileColour(id: Id): ColorKey {
  let hash = 0x811c9dc5;
  for (let index = 0; index < id.length; index += 1) {
    hash ^= id.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return COLOR_KEYS[hash % COLOR_KEYS.length]!;
}

/** What to actually paint: their choice, or the one they were given. */
export function profileColour(profile: Pick<Profile, 'id' | 'color'>): ColorKey {
  return profile.color ?? defaultProfileColour(profile.id);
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
