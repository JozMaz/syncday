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

/**
 * Everything a person typed — a group name, their own name — is escaped
 * before it goes into a message sent from our address, so nobody can use an
 * invitation to send their own links or markup to strangers.
 */
const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

/** A subject is one line; anything that could start a new header goes. */
const oneLine = (value: string) => value.replace(/[\r\n]+/g, ' ').trim();

const inviteLead = ({ groupName, invitedBy }: InviteEmail) =>
  `${invitedBy ? `${invitedBy} invited you` : 'You have been invited'} to the "${groupName}" schedule on Syncday.`;

function inviteHtml(message: InviteEmail): string {
  const link = escapeHtml(message.link);
  return `<p>${escapeHtml(inviteLead(message))}</p>
<p><a href="${link}">Open the invitation</a></p>
<p>Open this message on the iPhone where Syncday is installed.</p>`;
}

const inviteText = (message: InviteEmail) =>
  `${inviteLead(message)}\n\nOpen the invitation: ${message.link}\n\nOpen this message on the iPhone where Syncday is installed.`;

/**
 * Cloudflare Workers have no mail transport of their own, so delivery goes
 * through Resend. Everything else in the invite flow works without it: the app
 * always gets a link back and can send it through the system share sheet.
 */
function linkHtml(lead: string, link: string, ignore: string): string {
  const href = escapeHtml(link);
  return `<p>${escapeHtml(lead)}</p>
<p><a href="${href}">${href}</a></p>
<p>${escapeHtml(ignore)}</p>`;
}

const linkText = (lead: string, link: string, ignore: string) => `${lead}\n\n${link}\n\n${ignore}`;

export function resendSender(apiKey: string, from: string): EmailSender {
  const send = async (to: string, subject: string, html: string, text: string) => {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject: oneLine(subject), html, text }),
    });

    if (!response.ok) {
      throw new Error(`Resend refused the message: ${response.status}`);
    }
  };

  return {
    sendInvite: (message) =>
      send(message.to, `Join "${message.groupName}" on Syncday`, inviteHtml(message), inviteText(message)),

    sendVerification: (message) => {
      const lead = 'Open this link on your iPhone to confirm this address belongs to you.';
      const ignore = 'If you did not create a Syncday account, ignore this message.';
      return send(
        message.to,
        'Confirm your email for Syncday',
        linkHtml(lead, message.link, ignore),
        linkText(lead, message.link, ignore),
      );
    },

    sendPasswordReset: (message) => {
      const lead = 'Open this link on your iPhone to choose a new password. It works once and expires in an hour.';
      const ignore = 'If you did not ask for this, ignore this message — your password has not changed.';
      return send(
        message.to,
        'Reset your Syncday password',
        linkHtml(lead, message.link, ignore),
        linkText(lead, message.link, ignore),
      );
    },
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
  return resendSender(env.RESEND_API_KEY, env.INVITE_FROM_EMAIL ?? 'invites@syncday.app');
}
