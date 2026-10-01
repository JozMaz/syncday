import { inviteMessage } from '@scheduler/core';
import { Share } from 'react-native';
import type { CreatedInvite } from '@/sync';

/**
 * Creating the invitation and handing the link to the share sheet are one step:
 * with no mail provider configured the link is the only way it reaches anyone,
 * so it must never be created and then left sitting on the server.
 */
export async function sendInvite(
  email: string,
  onInvite: (email: string) => Promise<CreatedInvite | null>,
) {
  const created = await onInvite(email);
  if (!created) return;
  await Share.share({
    message: inviteMessage(created.groupName, created.link, created.invitedByName),
  }).catch(() => undefined);
}
