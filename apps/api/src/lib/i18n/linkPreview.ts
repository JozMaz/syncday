import type { Lang } from './lang';

export interface LinkPreview {
  title: string;
  description: string;
  locale: string;
}

/**
 * What a chat app shows under a shared invitation. The token never reaches the
 * server and every invitation has the same URL, so it speaks for any group.
 * The language is the sender's: their phone fetches the preview.
 */
export const invitePreview: Record<Lang, LinkPreview> = {
  en: {
    title: 'Join us on Syncday',
    description: 'A shared schedule for your family, team or club.',
    locale: 'en_US',
  },
  cs: {
    title: 'Přidejte se k nám v Syncday',
    description: 'Společný rozvrh pro rodinu, tým i klub.',
    locale: 'cs_CZ',
  },
  pl: {
    title: 'Dołącz do nas w Syncday',
    description: 'Wspólny harmonogram dla rodziny, zespołu lub klubu.',
    locale: 'pl_PL',
  },
};
