import { COLOR_KEYS, type ColorKey, type Id, type Plan, type SyncMeta } from '../domain/common';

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
  /** The owner's plan, which is what unlocks shared Pro features for everyone in it. */
  ownerPlan: Plan;
  /** Working hours as minutes of the day; null when the group keeps none. */
  workFrom: number | null;
  workTo: number | null;
}

export interface GroupMember extends SyncMeta {
  id: Id;
  groupId: Id;
  userId: Id;
  role: GroupRole;
  /** Whether the group may see when this member is busy with their own plans. */
  shareBusy: boolean;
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
  return COLOR_KEYS[hashId(id) % COLOR_KEYS.length]!;
}

function hashId(id: Id): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < id.length; index += 1) {
    hash ^= id.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
}

/** Greys and browns would read as "personal"; a group always gets a clear hue. */
const GROUP_COLOURS = [
  'coral',
  'orange',
  'amber',
  'green',
  'teal',
  'sky',
  'indigo',
  'violet',
  'magenta',
  'rose',
] as const satisfies readonly ColorKey[];

/** Stable per group without storing anything: derived from its id. */
export function groupColour(group: Pick<Group, 'id'>): ColorKey {
  return GROUP_COLOURS[hashId(group.id) % GROUP_COLOURS.length]!;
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
