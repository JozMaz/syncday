import { emailHtml, emailText, type EmailContent } from './emailLayout';
import { EMAIL_COPY } from './i18n/emailCopy';
import type { Lang } from './i18n/lang';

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

/**
 * Cloudflare Workers have no mail transport of their own, so delivery goes
 * through Resend. Everything else in the invite flow works without it: the app
 * always gets a link back and can send it through the system share sheet.
 */
export function resendSender(apiKey: string, from: string, lang: Lang = 'en'): EmailSender {
  const copy = EMAIL_COPY[lang];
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

  const deliver = (to: string, { subject, content }: { subject: string; content: EmailContent }) =>
    send(to, subject, emailHtml(content, lang), emailText(content));

  return {
    sendInvite: (message) => deliver(message.to, copy.invite(message)),
    sendVerification: ({ to, link }) => deliver(to, copy.verification({ link })),
    sendPasswordReset: ({ to, link }) => deliver(to, copy.passwordReset({ link })),
    sendEmailChange: ({ to, link }) => deliver(to, copy.emailChange({ link })),
    sendEmailChanged: ({ to, newEmail }) => deliver(to, copy.emailChanged({ maskedEmail: maskEmail(newEmail) })),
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

/** Emails go out in the language of the request that caused them. */
export function senderFor(
  env: {
    RESEND_API_KEY?: string;
    INVITE_FROM_EMAIL?: string;
  },
  lang: Lang = 'en',
): EmailSender {
  if (!env.RESEND_API_KEY) return noopSender;
  return resendSender(env.RESEND_API_KEY, env.INVITE_FROM_EMAIL ?? 'Syncday <no-reply@getsyncday.com>', lang);
}
