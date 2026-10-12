import { emailHtml, emailText, type EmailContent } from './emailLayout';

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

export interface ChangedEmail {
  to: string;
  newEmail: string;
}

export interface EmailSender {
  sendInvite(message: InviteEmail): Promise<void>;
  sendVerification(message: LinkEmail): Promise<void>;
  sendPasswordReset(message: LinkEmail): Promise<void>;
  sendEmailChange(message: LinkEmail): Promise<void>;
  sendEmailChanged(message: ChangedEmail): Promise<void>;
}

/** Enough of an address to recognise it, not enough to hand it to whoever reads the old inbox. */
export const maskEmail = (email: string) => {
  const [name = '', domain = ''] = email.split('@');
  return `${name.slice(0, 1)}•••@${domain}`;
};

/** A subject is one line; anything that could start a new header goes. */
const oneLine = (value: string) => value.replace(/[\r\n]+/g, ' ').trim();

const openOnIphone = 'Open this email on the iPhone where Syncday is installed.';

const inviteContent = ({ groupName, invitedBy, link }: InviteEmail): EmailContent => ({
  heading: invitedBy ? `${invitedBy} invited you to "${groupName}"` : `You're invited to "${groupName}"`,
  lead: `Join the group on Syncday to see its schedule next to your own. ${openOnIphone}`,
  action: { label: 'Open invitation', link },
  footnote: "Don't have Syncday yet? Install it from the App Store, then open this email again.",
});

/**
 * Cloudflare Workers have no mail transport of their own, so delivery goes
 * through Resend. Everything else in the invite flow works without it: the app
 * always gets a link back and can send it through the system share sheet.
 */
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

  const deliver = (to: string, subject: string, content: EmailContent) =>
    send(to, subject, emailHtml(content), emailText(content));

  return {
    sendInvite: (message) => deliver(message.to, `Join "${message.groupName}" on Syncday`, inviteContent(message)),

    sendVerification: ({ to, link }) =>
      deliver(to, 'Confirm your email for Syncday', {
        heading: 'Confirm your email',
        lead: `Confirm this address for your Syncday account. ${openOnIphone}`,
        action: { label: 'Confirm email', link },
        footnote: "If you didn't create a Syncday account, you can ignore this email.",
      }),

    sendPasswordReset: ({ to, link }) =>
      deliver(to, 'Reset your Syncday password', {
        heading: 'Reset your password',
        lead: `Choose a new password for your Syncday account. ${openOnIphone} The link works once and expires in an hour.`,
        action: { label: 'Choose a new password', link },
        footnote: "If you didn't ask for this, you can ignore this email. Your password hasn't changed.",
      }),

    sendEmailChange: ({ to, link }) =>
      deliver(to, 'Confirm your new email for Syncday', {
        heading: 'Confirm your new email',
        lead: `Make this the email for your Syncday account. ${openOnIphone}`,
        action: { label: 'Confirm new email', link },
        footnote: "If you didn't ask for this, you can ignore this email. Nothing changes until the link is opened.",
      }),

    sendEmailChanged: ({ to, newEmail }) =>
      deliver(to, 'Your Syncday email was changed', {
        heading: 'Your email was changed',
        lead: `Your Syncday account now uses ${maskEmail(newEmail)}. This address no longer receives its emails.`,
        footnote: "If you didn't do this, write to support@getsyncday.com straight away.",
      }),
  };
}

/** Used when no key is configured; an invite still has its share link. */
export const noopSender: EmailSender = {
  async sendInvite() {},
  async sendVerification() {},
  async sendPasswordReset() {},
  async sendEmailChange() {},
  async sendEmailChanged() {},
};

export function senderFor(env: {
  RESEND_API_KEY?: string;
  INVITE_FROM_EMAIL?: string;
}): EmailSender {
  if (!env.RESEND_API_KEY) return noopSender;
  return resendSender(env.RESEND_API_KEY, env.INVITE_FROM_EMAIL ?? 'Syncday <no-reply@getsyncday.com>');
}
