import { APP_STORE_URL } from '../appStore';
import type { EmailContent } from '../emailLayout';
import type { Lang } from './lang';

interface Link {
  link: string;
}

/** Each email, written for each language rather than translated line by line. */
export interface EmailCopy {
  invite(message: Link & { groupName: string; invitedBy: string | null }): { subject: string; content: EmailContent };
  verification(message: Link): { subject: string; content: EmailContent };
  passwordReset(message: Link): { subject: string; content: EmailContent };
  emailChange(message: Link): { subject: string; content: EmailContent };
  emailChanged(message: { maskedEmail: string }): { subject: string; content: EmailContent };
}

const support = 'support@getsyncday.com';

const en: EmailCopy = (() => {
  const open = 'Open this email on the iPhone where Syncday is installed.';
  return {
    invite: ({ groupName, invitedBy, link }) => ({
      subject: `Join "${groupName}" on Syncday`,
      content: {
        heading: invitedBy ? `${invitedBy} invited you to "${groupName}"` : `You're invited to "${groupName}"`,
        lead: `Join the group on Syncday to see its schedule next to your own. ${open}`,
        action: { label: 'Open invitation', link },
        footnote: "Don't have Syncday yet? Install it from the App Store, then open this email again.",
        footnoteLink: { label: 'Get Syncday on the App Store', link: APP_STORE_URL },
      },
    }),
    verification: ({ link }) => ({
      subject: 'Confirm your email for Syncday',
      content: {
        heading: 'Confirm your email',
        lead: `Confirm this address for your Syncday account. ${open}`,
        action: { label: 'Confirm email', link },
        footnote: "If you didn't create a Syncday account, you can ignore this email.",
      },
    }),
    passwordReset: ({ link }) => ({
      subject: 'Reset your Syncday password',
      content: {
        heading: 'Reset your password',
        lead: `Choose a new password for your Syncday account. ${open} The link works once and expires in an hour.`,
        action: { label: 'Choose a new password', link },
        footnote: "If you didn't ask for this, you can ignore this email. Your password hasn't changed.",
      },
    }),
    emailChange: ({ link }) => ({
      subject: 'Confirm your new email for Syncday',
      content: {
        heading: 'Confirm your new email',
        lead: `Make this the email for your Syncday account. ${open}`,
        action: { label: 'Confirm new email', link },
        footnote: "If you didn't ask for this, you can ignore this email. Nothing changes until the link is opened.",
      },
    }),
    emailChanged: ({ maskedEmail }) => ({
      subject: 'Your Syncday email was changed',
      content: {
        heading: 'Your email was changed',
        lead: `Your Syncday account now uses ${maskedEmail}. This address no longer receives its emails.`,
        footnote: `If you didn't do this, write to ${support} straight away.`,
      },
    }),
  };
})();

const cs: EmailCopy = (() => {
  const open = 'Otevřete tento e-mail v iPhonu, ve kterém máte Syncday.';
  return {
    invite: ({ groupName, invitedBy, link }) => ({
      subject: `Připojte se ke skupině „${groupName}“ v Syncday`,
      content: {
        heading: invitedBy ? `${invitedBy} vás zve do skupiny „${groupName}“` : `Pozvánka do skupiny „${groupName}“`,
        lead: `Připojte se ke skupině v Syncday a uvidíte její program hned vedle svého. ${open}`,
        action: { label: 'Otevřít pozvánku', link },
        footnote: 'Ještě nemáte Syncday? Nainstalujte si ho z App Storu a pak tento e-mail otevřete znovu.',
        footnoteLink: { label: 'Stáhnout Syncday z App Storu', link: APP_STORE_URL },
      },
    }),
    verification: ({ link }) => ({
      subject: 'Potvrďte svůj e-mail pro Syncday',
      content: {
        heading: 'Potvrďte svůj e-mail',
        lead: `Potvrďte tuto adresu pro svůj účet Syncday. ${open}`,
        action: { label: 'Potvrdit e-mail', link },
        footnote: 'Pokud jste si účet Syncday nezakládali, můžete tento e-mail ignorovat.',
      },
    }),
    passwordReset: ({ link }) => ({
      subject: 'Obnovení hesla k Syncday',
      content: {
        heading: 'Obnovte si heslo',
        lead: `Zvolte nové heslo ke svému účtu Syncday. ${open} Odkaz funguje jen jednou a platí hodinu.`,
        action: { label: 'Zvolit nové heslo', link },
        footnote: 'Pokud jste o obnovení nežádali, můžete tento e-mail ignorovat. Vaše heslo se nezměnilo.',
      },
    }),
    emailChange: ({ link }) => ({
      subject: 'Potvrďte nový e-mail pro Syncday',
      content: {
        heading: 'Potvrďte nový e-mail',
        lead: `Nastavte tuto adresu jako e-mail svého účtu Syncday. ${open}`,
        action: { label: 'Potvrdit nový e-mail', link },
        footnote: 'Pokud jste o změnu nežádali, můžete tento e-mail ignorovat. Dokud odkaz neotevřete, nic se nezmění.',
      },
    }),
    emailChanged: ({ maskedEmail }) => ({
      subject: 'E-mail vašeho účtu Syncday byl změněn',
      content: {
        heading: 'Váš e-mail byl změněn',
        lead: `Váš účet Syncday teď používá adresu ${maskedEmail}. Na tuto adresu už jeho e-maily chodit nebudou.`,
        footnote: `Pokud jste to nebyli vy, napište nám hned na ${support}.`,
      },
    }),
  };
})();

const pl: EmailCopy = (() => {
  const open = 'Otwórz tę wiadomość na iPhonie, na którym masz Syncday.';
  return {
    invite: ({ groupName, invitedBy, link }) => ({
      subject: `Dołącz do grupy „${groupName}” w Syncday`,
      content: {
        heading: invitedBy ? `${invitedBy} zaprasza Cię do grupy „${groupName}”` : `Zaproszenie do grupy „${groupName}”`,
        lead: `Dołącz do grupy w Syncday, aby widzieć jej plan obok swojego. ${open}`,
        action: { label: 'Otwórz zaproszenie', link },
        footnote: 'Nie masz jeszcze Syncday? Zainstaluj aplikację z App Store, a potem otwórz tę wiadomość ponownie.',
        footnoteLink: { label: 'Pobierz Syncday z App Store', link: APP_STORE_URL },
      },
    }),
    verification: ({ link }) => ({
      subject: 'Potwierdź swój e-mail w Syncday',
      content: {
        heading: 'Potwierdź swój e-mail',
        lead: `Potwierdź ten adres dla swojego konta Syncday. ${open}`,
        action: { label: 'Potwierdź e-mail', link },
        footnote: 'Jeśli to nie Ty zakładasz konto Syncday, możesz zignorować tę wiadomość.',
      },
    }),
    passwordReset: ({ link }) => ({
      subject: 'Resetowanie hasła do Syncday',
      content: {
        heading: 'Zresetuj hasło',
        lead: `Wybierz nowe hasło do swojego konta Syncday. ${open} Link działa tylko raz i wygasa po godzinie.`,
        action: { label: 'Wybierz nowe hasło', link },
        footnote: 'Jeśli to nie Ty o to prosisz, możesz zignorować tę wiadomość. Twoje hasło się nie zmieniło.',
      },
    }),
    emailChange: ({ link }) => ({
      subject: 'Potwierdź nowy e-mail w Syncday',
      content: {
        heading: 'Potwierdź nowy e-mail',
        lead: `Ustaw ten adres jako e-mail swojego konta Syncday. ${open}`,
        action: { label: 'Potwierdź nowy e-mail', link },
        footnote: 'Jeśli to nie Ty o to prosisz, możesz zignorować tę wiadomość. Nic się nie zmieni, dopóki nie otworzysz linku.',
      },
    }),
    emailChanged: ({ maskedEmail }) => ({
      subject: 'Adres e-mail Twojego konta Syncday został zmieniony',
      content: {
        heading: 'Twój e-mail został zmieniony',
        lead: `Twoje konto Syncday używa teraz adresu ${maskedEmail}. Ten adres nie będzie już dostawać jego wiadomości.`,
        footnote: `Jeśli to nie Ty, od razu napisz do nas na ${support}.`,
      },
    }),
  };
})();

export const EMAIL_COPY: Record<Lang, EmailCopy> = { en, cs, pl };
