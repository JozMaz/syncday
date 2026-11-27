import type { FeedbackContext, FeedbackKind } from '../db/schema';
import type { Env } from './env';

const KIND_LABEL: Record<FeedbackKind, string> = { idea: 'Idea', problem: 'Problem', other: 'Message' };

export interface FeedbackMail {
  kind: FeedbackKind;
  message: string;
  context: FeedbackContext;
  sender: { email: string | null; name: string };
}

type MailEnv = Pick<Env, 'RESEND_API_KEY' | 'INVITE_FROM_EMAIL' | 'FEEDBACK_EMAIL'>;

/** Tells whoever runs Syncday about a new message; replying to it answers the person who sent it. */
export async function mailFeedback(env: MailEnv, mail: FeedbackMail): Promise<void> {
  if (!env.RESEND_API_KEY || !env.FEEDBACK_EMAIL) return;

  const opening = mail.message.replace(/\s+/g, ' ').slice(0, 60);
  const details = Object.entries(mail.context).map(([key, value]) => `${key}: ${value}`);
  const text = [mail.message, '', '--', `${mail.sender.name} <${mail.sender.email ?? 'no email'}>`, ...details].join('\n');

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.INVITE_FROM_EMAIL ?? 'Syncday <no-reply@getsyncday.com>',
      to: env.FEEDBACK_EMAIL,
      reply_to: mail.sender.email ?? undefined,
      subject: `Syncday ${KIND_LABEL[mail.kind]}: ${opening}`,
      text,
    }),
  });
  if (!response.ok) throw new Error(`Resend refused the feedback mail: ${response.status}`);
}
