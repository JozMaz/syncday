import { HTTPException } from 'hono/http-exception';

/**
 * Every invitation sends an email and maybe a push, so a rolling day's worth is
 * capped per sender and, across all groups, per address. Resends count too.
 */
export const INVITE_QUOTA = { perSenderPerDay: 50, perRecipientPerDay: 5 } as const;

export const tooManyInvites = (message: string) =>
  new HTTPException(429, { message, cause: { code: 'invite_quota' } });
