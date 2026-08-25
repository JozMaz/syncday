export interface InviteEmail {
  to: string;
  groupName: string;
  invitedBy: string | null;
  link: string;
}

export interface LinkEmail {
  to: string;
  link: string;
}

export interface EmailSender {
  sendInvite(message: InviteEmail): Promise<void>;
  sendVerification(message: LinkEmail): Promise<void>;
  sendPasswordReset(message: LinkEmail): Promise<void>;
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
function linkHtml(lead: string, link: string, ignore: string): string {
  return `<p>${lead}</p>
<p><a href="${link}">${link}</a></p>
<p>${ignore}</p>`;
}

export function resendSender(apiKey: string, from: string): EmailSender {
  const send = async (to: string, subject: string, html: string) => {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, html }),
    });

    if (!response.ok) {
      throw new Error(`Resend refused the message: ${response.status}`);
    }
  };

  return {
    sendInvite: (message) =>
      send(message.to, `Join "${message.groupName}" on Scheduler`, inviteHtml(message)),

    sendVerification: (message) =>
      send(
        message.to,
        'Confirm your email for Scheduler',
        linkHtml(
          'Open this link to confirm this address belongs to you.',
          message.link,
          'If you did not create a Scheduler account, ignore this message.',
        ),
      ),

    sendPasswordReset: (message) =>
      send(
        message.to,
        'Reset your Scheduler password',
        linkHtml(
          'Open this link to choose a new password. It works once and expires in an hour.',
          message.link,
          'If you did not ask for this, ignore this message — your password has not changed.',
        ),
      ),
  };
}

/** Used when no key is configured; an invite still has its share link. */
export const noopSender: EmailSender = {
  async sendInvite() {},
  async sendVerification() {},
  async sendPasswordReset() {},
};

export function senderFor(env: {
  RESEND_API_KEY?: string;
  INVITE_FROM_EMAIL?: string;
}): EmailSender {
  if (!env.RESEND_API_KEY) return noopSender;
  return resendSender(env.RESEND_API_KEY, env.INVITE_FROM_EMAIL ?? 'invites@scheduler.app');
}
