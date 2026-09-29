import type {
  AccountType,
  ColorKey,
  EventPolicy,
  Group,
  GroupInvite,
  GroupMember,
  GroupRole,
} from '@scheduler/core';
import { mirrorGroup } from '@/db';
import { authedRequest } from './client';
import { API_URL } from './config';
import type { Account } from './session';

export interface CreatedInvite {
  invite: { id: string; email: string; role: GroupRole; expiresAt: string };
  link: string;
  /** False when no mail provider is configured; the link is then the delivery. */
  emailed: boolean;
  groupName: string;
  invitedByName: string | null;
}

export interface PendingInviteList {
  invites: GroupInvite[];
}

export async function createGroup(name: string): Promise<Group> {
  const { group, member } = await authedRequest<{ group: Group; member: GroupMember }>(
    '/v1/groups',
    { method: 'POST', body: JSON.stringify({ name }) },
  );

  // Written locally at once: the screen that opens next reads the mirror.
  await mirrorGroup(group, member);
  return group;
}

export function updateGroup(
  id: string,
  patch: { name?: string; eventPolicy?: EventPolicy; workFrom?: number | null; workTo?: number | null },
) {
  return authedRequest<Group>(`/v1/groups/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function deleteGroup(id: string) {
  return authedRequest<null>(`/v1/groups/${id}`, { method: 'DELETE' });
}

export function leaveGroup(id: string) {
  return authedRequest<null>(`/v1/groups/${id}/leave`, { method: 'POST' });
}

export function setMemberRole(groupId: string, userId: string, role: 'editor' | 'member') {
  return authedRequest<unknown>(`/v1/groups/${groupId}/members/${userId}`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });
}

export function removeMember(groupId: string, userId: string) {
  return authedRequest<null>(`/v1/groups/${groupId}/members/${userId}`, { method: 'DELETE' });
}

export function inviteToGroup(groupId: string, email: string, role: 'editor' | 'member') {
  return authedRequest<CreatedInvite>(`/v1/groups/${groupId}/invites`, {
    method: 'POST',
    body: JSON.stringify({ email, role }),
  });
}

export function listGroupInvites(groupId: string) {
  return authedRequest<{ invites: GroupInvite[] }>(`/v1/groups/${groupId}/invites`);
}

export function revokeInvite(groupId: string, inviteId: string) {
  return authedRequest<null>(`/v1/groups/${groupId}/invites/${inviteId}`, { method: 'DELETE' });
}

export function pendingInvites() {
  return authedRequest<PendingInviteList>('/v1/invites/pending');
}

/** Used when a share link is opened; the token is proof on its own. */
export function acceptInviteToken(token: string) {
  return authedRequest<GroupInvite>('/v1/invites/accept', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}

export function acceptInvite(inviteId: string) {
  return authedRequest<GroupInvite>(`/v1/invites/${inviteId}/accept`, { method: 'POST' });
}

export function declineInvite(inviteId: string) {
  return authedRequest<null>(`/v1/invites/${inviteId}/decline`, { method: 'POST' });
}

export function updateProfile(patch: {
  firstName?: string | null;
  lastName?: string | null;
  color?: ColorKey;
  onboarded?: true;
  accountType?: AccountType;
}) {
  return authedRequest<Account>('/v1/me', { method: 'PATCH', body: JSON.stringify(patch) });
}

/**
 * Sends the picked image inside the body rather than as raw bytes: React Native
 * rewrites `Content-Type` from the blob it is handed, and a blob read off a
 * `file://` URI carries no type, so the server was told the format was
 * something it did not support.
 */
export async function uploadAvatar(data: string, mimeType: string): Promise<Account> {
  return authedRequest<Account>('/v1/me/avatar', {
    method: 'PUT',
    body: JSON.stringify({ data, mimeType }),
  });
}

/** Avatars we host arrive as a path; a provider's own photo is already absolute. */
export function avatarSource(url: string | null | undefined): string | null {
  if (!url) return null;
  return url.startsWith('/') ? `${API_URL}${url}` : url;
}
