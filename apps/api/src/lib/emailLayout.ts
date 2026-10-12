export interface EmailContent {
  heading: string;
  lead: string;
  action: string;
  link: string;
  footnote: string;
}

/**
 * Everything a person typed — a group name, their own name — is escaped
 * before it goes into a message sent from our address, so nobody can use an
 * invitation to send their own links or markup to strangers.
 */
export const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

const footer = 'Syncday · getsyncday.com · support@getsyncday.com';

/** Inline styles only: most mail clients drop style sheets. */
export function emailHtml({ heading, lead, action, link, footnote }: EmailContent): string {
  const href = escapeHtml(link);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f2f2f7;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f2f7;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#12131a;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:18px;padding:32px 28px;">
<tr><td style="font-size:15px;font-weight:700;color:#3a7be0;padding-bottom:20px;">Syncday</td></tr>
<tr><td style="font-size:22px;line-height:1.3;font-weight:700;padding-bottom:12px;">${escapeHtml(heading)}</td></tr>
<tr><td style="font-size:16px;line-height:1.55;color:#3c3c43;padding-bottom:24px;">${escapeHtml(lead)}</td></tr>
<tr><td style="padding-bottom:24px;"><a href="${href}" style="display:inline-block;background:#3a7be0;color:#ffffff;text-decoration:none;font-size:16px;font-weight:600;padding:13px 22px;border-radius:12px;">${escapeHtml(action)}</a></td></tr>
<tr><td style="font-size:13px;line-height:1.5;color:#8e8e93;">${escapeHtml(footnote)}</td></tr>
</table>
<p style="font-size:12px;color:#8e8e93;margin:20px 0 0;">${footer}</p>
</td></tr>
</table>
</body></html>`;
}

export const emailText = ({ heading, lead, action, link, footnote }: EmailContent) =>
  `${heading}\n\n${lead}\n\n${action}: ${link}\n\n${footnote}\n\n--\n${footer}`;
