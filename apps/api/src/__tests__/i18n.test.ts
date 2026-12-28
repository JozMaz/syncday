import { describe, expect, it } from 'vitest';
import { APP_STORE_URL } from '../lib/appStore';
import { resendSender } from '../lib/email';
import { langFrom } from '../lib/i18n/lang';
import { translate, translateFields } from '../lib/i18n/messages';
import app from '../index';

describe('the language of a request', () => {
  it('is the first one the app speaks, in the order the device prefers', () => {
    expect(langFrom('cs-CZ, en;q=0.8')).toBe('cs');
    expect(langFrom('de-DE, pl-PL;q=0.9, en;q=0.8')).toBe('pl');
    expect(langFrom('de-DE')).toBe('en');
    expect(langFrom(undefined)).toBe('en');
  });
});

describe('messages for people', () => {
  it('come back in their language, with values kept', () => {
    expect(translate('Incorrect email or password', 'cs')).toBe('Nesprávný e-mail nebo heslo.');
    expect(translate('This group is full (25 people).', 'pl')).toBe('Grupa jest pełna (miejsc: 25).');
    expect(translate('image/tiff is not a supported image format', 'cs')).toBe('Tento formát obrázku není podporovaný.');
    expect(translate('Incorrect email or password', 'en')).toBe('Incorrect email or password');
    expect(translate('Something new', 'pl')).toBe('Something new');
    expect(translateFields({ email: 'Email is required', password: undefined }, 'pl')).toEqual({
      email: 'Podaj e-mail',
      password: undefined,
    });
  });

  it('reach the app through the error handler', async () => {
    const response = await app.request(
      '/v1/me',
      { headers: { 'Accept-Language': 'cs-CZ' } },
      { DATABASE_URL: 'postgres://unused', JWT_SECRET: 'test-secret' },
    );
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'Vaše přihlášení vypršelo. Přihlaste se znovu.' });
  });
});

describe('emails', () => {
  it('are written in the language they are sent in', async () => {
    const sent: { subject: string; html: string; text: string }[] = [];
    const original = globalThis.fetch;
    globalThis.fetch = (async (_url: string, init: RequestInit) => {
      sent.push(JSON.parse(String(init.body)));
      return new Response('{}', { status: 200 });
    }) as typeof fetch;
    try {
      await resendSender('key', 'Syncday <no-reply@getsyncday.com>', 'cs').sendInvite({
        to: 'a@example.com',
        groupName: 'Rodina',
        invitedBy: 'Jana',
        link: 'https://example.com/l/invite#x',
      });
      await resendSender('key', 'Syncday <no-reply@getsyncday.com>', 'pl').sendPasswordReset({
        to: 'a@example.com',
        link: 'https://example.com/l/reset#x',
      });
    } finally {
      globalThis.fetch = original;
    }
    expect(sent[0]!.subject).toBe('Připojte se ke skupině „Rodina“ v Syncday');
    expect(sent[0]!.html).toContain('<html lang="cs">');
    expect(sent[0]!.text).toContain('Jana vás zve do skupiny „Rodina“');
    expect(sent[1]!.subject).toBe('Resetowanie hasła do Syncday');
    expect(sent[1]!.text).toContain('Wybierz nowe hasło');
    expect(sent[0]!.html).toContain(`href="${APP_STORE_URL}"`);
    expect(sent[0]!.text).toContain(`Stáhnout Syncday z App Storu: ${APP_STORE_URL}`);
    expect(sent[1]!.text).not.toContain(APP_STORE_URL);
  });
});

describe('a link opened without the app', () => {
  it('points to the App Store', async () => {
    const page = await (await app.request('/l/invite')).text();
    expect(page).toContain(`href="${APP_STORE_URL}"`);
  });

  it('gives chat apps an invitation card in the sender’s language', async () => {
    const page = await (await app.request('/l/invite', { headers: { 'Accept-Language': 'cs-CZ' } })).text();
    expect(page).toContain('<meta property="og:title" content="Přidejte se k nám v Syncday">');
    expect(page).toContain('<meta property="og:image" content="https://getsyncday.com/img/invite.jpg">');
    expect(page).toContain('<title>Přidejte se k nám v Syncday</title>');
    expect(await (await app.request('/l/invite')).text()).toContain('content="Join us on Syncday"');
  });

  it('keeps other links without a card', async () => {
    expect(await (await app.request('/l/reset')).text()).not.toContain('og:image');
  });
});
