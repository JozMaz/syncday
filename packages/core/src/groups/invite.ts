import type { GroupInvite } from './types';

export const INVITE_TTL_DAYS = 14;

/**
 * Invitations are matched to accounts by address, so the address has to be
 * stored in one shape. Gmail-style dot and plus tricks are deliberately left
 * alone: two addresses that differ are treated as two people.
 */
export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEmail(value: string): boolean {
  return EMAIL_PATTERN.test(normaliseEmail(value));
}

export function inviteExpiry(now: Date = new Date()): Date {
  return new Date(now.getTime() + INVITE_TTL_DAYS * 86_400_000);
}

export function isInviteUsable(
  invite: Pick<GroupInvite, 'status' | 'expiresAt'>,
  now: Date = new Date(),
): boolean {
  return invite.status === 'pending' && new Date(invite.expiresAt) > now;
}

/**
 * The link a share sheet sends. A custom scheme rather than a web URL because
 * the app has no domain yet; swapping in a universal link later only changes
 * this one function.
 */
export function inviteLink(token: string, scheme = 'scheduler'): string {
  return `${scheme}://invite/${token}`;
}

export function inviteMessage(groupName: string, link: string, from: string | null): string {
  const who = from ? `${from} invited you` : 'You are invited';
  return `${who} to the "${groupName}" schedule on Scheduler.\n\n${link}`;
}
