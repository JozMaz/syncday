import { site } from '@/lib/site';

/**
 * The support address as a mail link. Wrapped so Cloudflare's address
 * obfuscation, whose decoding script the site's CSP would not run, leaves it be.
 */
export function SupportEmail({ className }: { className?: string }) {
  const link = `<a href="mailto:${site.supportEmail}" class="${className ?? 'text-brand hover:underline'}">${site.supportEmail}</a>`;
  return <span dangerouslySetInnerHTML={{ __html: `<!--email_off-->${link}<!--/email_off-->` }} />;
}
