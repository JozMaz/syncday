export interface InviteEmail {
  to: string;
  groupName: string;
  invitedBy: string | null;
  link: string;
}

export interface EmailSender {
  sendInvite(message: InviteEmail): Promise<void>;
}

function inviteHtml({ groupName, invitedBy, link }: InviteEmail): string {
  const who = invitedBy ? `${invitedBy} invited you` : 'You have been invited';
  return `<p>${who} to the <strong>${groupName}</strong> schedule on Scheduler.</p>
<p><a href="${link}">Open the invitation</a></p>
<p>If the link does not open, paste this into Scheduler: ${link}</p>`;
}

/**
 * Cloudflare Workers have no mail transport of their own, so delivery goes
 * through Resend. Everything else in the invite flow works without it: the app
 * always gets a link back and can send it through the system share sheet.
 */
export function resendSender(apiKey: string, from: string): EmailSender {
  return {
    async sendInvite(message) {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: message.to,
          subject: `Join "${message.groupName}" on Scheduler`,
          html: inviteHtml(message),
        }),
      });

      if (!response.ok) {
        throw new Error(`Resend rejected the invite: ${response.status}`);
      }
    },
  };
}

/** Used when no key is configured; the share link is the delivery mechanism. */
export const noopSender: EmailSender = {
  async sendInvite() {},
};

export function senderFor(env: {
  RESEND_API_KEY?: string;
  INVITE_FROM_EMAIL?: string;
}): EmailSender {
  if (!env.RESEND_API_KEY) return noopSender;
  return resendSender(env.RESEND_API_KEY, env.INVITE_FROM_EMAIL ?? 'invites@scheduler.app');
}
