import type { Lang } from './lang';

type Translations = Record<Exclude<Lang, 'en'>, string>;

/** A request the app never sends unless something is broken; the person gets a plain sentence. */
const technical: Translations = {
  cs: 'Požadavek se nepodařilo zpracovat. Zkuste to znovu.',
  pl: 'Nie udało się przetworzyć żądania. Spróbuj ponownie.',
};

const signedOut: Translations = {
  cs: 'Vaše přihlášení vypršelo. Přihlaste se znovu.',
  pl: 'Twoja sesja wygasła. Zaloguj się ponownie.',
};

const technicalMessages = [
  'Credentials payload is malformed',
  'Registration payload is malformed',
  'Invalid group payload',
  'Invalid profile payload',
  'Invalid settings payload',
  'changes payload is malformed',
  'Invalid push token',
  'Invalid role',
  'date must be YYYY-MM-DD',
  'from and to must be YYYY-MM-DD dates',
  'from and to must be dates',
  'from must not be after to',
  'range must not exceed one year',
  'refreshToken is required',
  'shareBusy must be true or false',
  'since must be an ISO timestamp',
  'Send JSON',
  'An image and its type are both required',
];

/**
 * Every message the server sends a person, in Czech and Polish. Keys are the
 * English text the routes throw, so a route never has to know about languages.
 */
const MESSAGES: Record<string, Translations> = {
  ...Object.fromEntries(technicalMessages.map((message) => [message, technical])),
  'Invalid or expired token': signedOut,
  'Missing bearer token': signedOut,
  'Refresh token rejected': signedOut,
  Unauthorized: signedOut,
  'Too many attempts. Wait a minute and try again.': {
    cs: 'Příliš mnoho pokusů. Počkejte chvíli a zkuste to znovu.',
    pl: 'Zbyt wiele prób. Odczekaj chwilę i spróbuj ponownie.',
  },
  'That request is too large': { cs: 'Požadavek je příliš velký.', pl: 'Żądanie jest za duże.' },
  'Confirm your email first': {
    cs: 'Nejdřív potvrďte svůj e-mail.',
    pl: 'Najpierw potwierdź swój e-mail.',
  },
  "You've sent a lot today. Try again tomorrow.": {
    cs: 'Dnes jste nám poslali hodně zpráv. Zkuste to prosím zítra.',
    pl: 'To już dużo wiadomości jak na jeden dzień. Spróbuj jutro.',
  },
  'Write a message first': {
    cs: 'Nejdřív napište zprávu.',
    pl: 'Najpierw napisz wiadomość.',
  },
  'The App Store could not be reached. Try again in a moment.': {
    cs: 'Nepodařilo se spojit s App Storem. Zkuste to za chvíli.',
    pl: 'Nie udało się połączyć z App Store. Spróbuj za chwilę.',
  },
  'Internal error': { cs: 'Na serveru došlo k chybě. Zkuste to za chvíli.', pl: 'Wystąpił błąd serwera. Spróbuj za chwilę.' },
  'Not found': { cs: 'Nenalezeno.', pl: 'Nie znaleziono.' },
  'Not allowed': { cs: 'Na tohle nemáte oprávnění.', pl: 'Nie masz do tego uprawnień.' },
  'Some details need fixing': { cs: 'Některé údaje je potřeba opravit.', pl: 'Niektóre dane trzeba poprawić.' },
  'Choose a different password': { cs: 'Zvolte jiné heslo.', pl: 'Wybierz inne hasło.' },
  'A confirmation token is required': { cs: 'Odkaz je neúplný. Otevřete ho znovu z e-mailu.', pl: 'Link jest niepełny. Otwórz go ponownie z e-maila.' },
  'A token and a password are required': { cs: 'Odkaz je neúplný, nebo chybí heslo.', pl: 'Link jest niepełny albo brakuje hasła.' },
  'An Apple token and its nonce are required': {
    cs: 'Přihlášení přes Apple se nepodařilo dokončit. Zkuste to znovu.',
    pl: 'Nie udało się dokończyć logowania przez Apple. Spróbuj ponownie.',
  },
  'An email address is required': { cs: 'Zadejte e-mailovou adresu.', pl: 'Podaj adres e-mail.' },
  'An invitation needs an email address': { cs: 'K pozvánce je potřeba e-mailová adresa.', pl: 'Zaproszenie wymaga adresu e-mail.' },
  'An invitation token is required': { cs: 'Odkaz na pozvánku je neúplný.', pl: 'Link do zaproszenia jest niepełny.' },
  'Enter a valid email address': { cs: 'Zadejte platnou e-mailovou adresu.', pl: 'Podaj prawidłowy adres e-mail.' },
  'Give the group a name': { cs: 'Pojmenujte skupinu.', pl: 'Nadaj grupie nazwę.' },
  'Invalid confirmation': { cs: 'Potvrzení není platné.', pl: 'Potwierdzenie jest nieprawidłowe.' },
  'That search is too long': { cs: 'Hledaný text je příliš dlouhý.', pl: 'Wyszukiwany tekst jest za długi.' },
  'This account has no address to confirm': {
    cs: 'Tento účet nemá žádnou adresu k potvrzení.',
    pl: 'To konto nie ma adresu do potwierdzenia.',
  },
  "As the owner, you can't leave the group. Delete it instead.": {
    cs: 'Jako vlastník nemůžete skupinu opustit. Můžete ji ale smazat.',
    pl: 'Jako właściciel nie możesz opuścić grupy. Możesz ją za to usunąć.',
  },
  "That's already your email": { cs: 'To už je vaše e-mailová adresa.', pl: 'To już jest Twój adres e-mail.' },
  'A link was sent a moment ago. Check your inbox, or try again in an hour.': {
    cs: 'Odkaz jsme poslali před chvílí. Podívejte se do schránky, nebo to zkuste znovu za hodinu.',
    pl: 'Link wysłaliśmy przed chwilą. Sprawdź skrzynkę albo spróbuj ponownie za godzinę.',
  },
  'That address already has an account. Sign in instead.': {
    cs: 'S touto adresou už účet existuje. Přihlaste se.',
    pl: 'Konto z tym adresem już istnieje. Zaloguj się.',
  },
  'That address is already confirmed': { cs: 'Tato adresa už je potvrzená.', pl: 'Ten adres jest już potwierdzony.' },
  'That link has expired or was already used': {
    cs: 'Platnost odkazu vypršela, nebo už byl použit.',
    pl: 'Link wygasł lub został już użyty.',
  },
  'That link has expired, was already used, or belongs to another account': {
    cs: 'Platnost odkazu vypršela, odkaz už byl použit, nebo patří k jinému účtu.',
    pl: 'Link wygasł, został już użyty albo należy do innego konta.',
  },
  'That person is already in the group': { cs: 'Tento člověk už ve skupině je.', pl: 'Ta osoba jest już w grupie.' },
  'This account was deleted.': { cs: 'Tento účet byl smazán.', pl: 'To konto zostało usunięte.' },
  'This account has been deleted': { cs: 'Tento účet byl smazán.', pl: 'To konto zostało usunięte.' },
  'This account no longer exists': { cs: 'Tento účet už neexistuje.', pl: 'To konto już nie istnieje.' },
  'Your photo was just changed on another device. Try again.': {
    cs: 'Fotka se právě změnila na jiném zařízení. Zkuste to znovu.',
    pl: 'Zdjęcie zostało właśnie zmienione na innym urządzeniu. Spróbuj ponownie.',
  },
  'This email already has a Syncday account. Sign in with your email and password, or reset the password.': {
    cs: 'S tímto e-mailem už účet v Syncday existuje. Přihlaste se e-mailem a heslem, nebo si heslo obnovte.',
    pl: 'Z tym adresem e-mail istnieje już konto Syncday. Zaloguj się e-mailem i hasłem albo zresetuj hasło.',
  },
  'That invitation has expired or was already used': {
    cs: 'Platnost pozvánky vypršela, nebo už byla použita.',
    pl: 'Zaproszenie wygasło lub zostało już użyte.',
  },
  "Confirm it's you to change your email": {
    cs: 'Pro změnu e-mailu potvrďte, že jste to vy.',
    pl: 'Potwierdź, że to Ty, aby zmienić adres e-mail.',
  },
  "The group's owner always keeps their role": {
    cs: 'Vlastník skupiny si svou roli ponechává vždy.',
    pl: 'Właściciel grupy zawsze zachowuje swoją rolę.',
  },
  "The group's owner can't be removed": { cs: 'Vlastníka skupiny nelze odebrat.', pl: 'Nie można usunąć właściciela grupy.' },
  'Only the group owner can do that': { cs: 'To může udělat jen vlastník skupiny.', pl: 'Może to zrobić tylko właściciel grupy.' },
  'Only the people who run this group can see its progress': {
    cs: 'Pokrok skupiny vidí jen ti, kdo ji vedou.',
    pl: 'Postępy grupy widzą tylko osoby, które nią zarządzają.',
  },
  'Sign in again to delete your account': {
    cs: 'Pro smazání účtu se znovu přihlaste.',
    pl: 'Zaloguj się ponownie, aby usunąć konto.',
  },
  'This invitation was sent to a different email address': {
    cs: 'Tato pozvánka byla poslána na jinou e-mailovou adresu.',
    pl: 'To zaproszenie zostało wysłane na inny adres e-mail.',
  },
  'You can only view this group': { cs: 'Tuto skupinu můžete jen prohlížet.', pl: 'Tę grupę możesz tylko przeglądać.' },
  'No such image': { cs: 'Obrázek nebyl nalezen.', pl: 'Nie znaleziono obrazu.' },
  'No such user': { cs: 'Uživatel nebyl nalezen.', pl: 'Nie znaleziono użytkownika.' },
  'User not found': { cs: 'Uživatel nebyl nalezen.', pl: 'Nie znaleziono użytkownika.' },
  'Settings not found': { cs: 'Nastavení nebylo nalezeno.', pl: 'Nie znaleziono ustawień.' },
  'That group no longer exists': { cs: 'Tato skupina už neexistuje.', pl: 'Ta grupa już nie istnieje.' },
  'This group no longer exists': { cs: 'Tato skupina už neexistuje.', pl: 'Ta grupa już nie istnieje.' },
  'That person is no longer in the group': { cs: 'Tento člověk už ve skupině není.', pl: 'Tej osoby nie ma już w grupie.' },
  'This invitation no longer exists': { cs: 'Tato pozvánka už neexistuje.', pl: 'To zaproszenie już nie istnieje.' },
  "Sign in with Apple didn't work. Try again.": {
    cs: 'Přihlášení přes Apple se nepodařilo. Zkuste to znovu.',
    pl: 'Logowanie przez Apple nie powiodło się. Spróbuj ponownie.',
  },
  'Incorrect email or password': { cs: 'Nesprávný e-mail nebo heslo.', pl: 'Nieprawidłowy e-mail lub hasło.' },
  'Free accounts can run one group. Upgrade for more.': {
    cs: 'Účet zdarma může vést jednu skupinu. S Pro jich můžete mít víc.',
    pl: 'Darmowe konto może prowadzić jedną grupę. Z Pro możesz mieć ich więcej.',
  },
  'This group is full. Ask its owner to make room.': {
    cs: 'Skupina je plná. Místo v ní může uvolnit její vlastník.',
    pl: 'Grupa jest pełna. Poproś właściciela o zwolnienie miejsca.',
  },
  'This is part of Pro for groups.': { cs: 'Tohle je součástí Pro pro skupiny.', pl: 'To część Pro dla grup.' },
  'That image is too large': { cs: 'Obrázek je příliš velký.', pl: 'Obraz jest za duży.' },
  'The image is empty': { cs: 'Obrázek je prázdný.', pl: 'Obraz jest pusty.' },
  'The image could not be read': { cs: 'Obrázek se nepodařilo načíst.', pl: 'Nie udało się odczytać obrazu.' },
  'That file is not the image it claims to be': { cs: 'Tento soubor není platný obrázek.', pl: 'Ten plik nie jest prawidłowym obrazem.' },
  'You have sent a lot of invitations today. Please try again tomorrow.': {
    cs: 'Dnes jste poslali hodně pozvánek. Zkuste to prosím zítra.',
    pl: 'Wysłano dziś dużo zaproszeń. Spróbuj ponownie jutro.',
  },
  'That address has had enough invitations for today. Please try again tomorrow.': {
    cs: 'Na tuto adresu už dnes odešlo dost pozvánek. Zkuste to prosím zítra.',
    pl: 'Na ten adres wysłano już dziś wystarczająco dużo zaproszeń. Spróbuj ponownie jutro.',
  },
  // Form fields, checked again on the server with the app's own rules.
  'Choose a password': { cs: 'Zvolte heslo', pl: 'Wybierz hasło' },
  'That password is too long': { cs: 'Heslo je příliš dlouhé', pl: 'Hasło jest za długie' },
  'Email is required': { cs: 'Zadejte e-mail', pl: 'Podaj e-mail' },
  'That does not look like an email address': { cs: 'Tohle nevypadá jako e-mailová adresa', pl: 'To nie wygląda na adres e-mail' },
  'Repeat the password': { cs: 'Zopakujte heslo', pl: 'Powtórz hasło' },
  'The passwords do not match': { cs: 'Hesla se neshodují', pl: 'Hasła nie są takie same' },
  'First name is required': { cs: 'Zadejte jméno', pl: 'Podaj imię' },
  'Last name is required': { cs: 'Zadejte příjmení', pl: 'Podaj nazwisko' },
  'First name is too long': { cs: 'Jméno je příliš dlouhé', pl: 'Imię jest za długie' },
  'Last name is too long': { cs: 'Příjmení je příliš dlouhé', pl: 'Nazwisko jest za długie' },
  'Enter your password': { cs: 'Zadejte heslo', pl: 'Podaj hasło' },
};

/** Messages carrying a value of their own. */
const PATTERNS: [RegExp, Translations][] = [
  [/^This group is full \((\d+) people\)\.$/, { cs: 'Skupina je plná (míst: $1).', pl: 'Grupa jest pełna (miejsc: $1).' }],
  [/^Use at least (\d+) characters$/, { cs: 'Použijte aspoň $1 znaků', pl: 'Użyj co najmniej $1 znaków' }],
  [/^.+ is not a supported image format$/, { cs: 'Tento formát obrázku není podporovaný.', pl: 'Ten format obrazu nie jest obsługiwany.' }],
];

/** The message in the person's language, or as it is when there is no translation. */
export function translate(message: string, lang: Lang): string {
  if (lang === 'en') return message;
  const known = MESSAGES[message];
  if (known) return known[lang];
  for (const [pattern, translations] of PATTERNS) {
    if (pattern.test(message)) return message.replace(pattern, translations[lang]);
  }
  return message;
}

export function translateFields<T extends Record<string, string | undefined>>(fields: T, lang: Lang): T {
  return Object.fromEntries(
    Object.entries(fields).map(([field, message]) => [field, message === undefined ? message : translate(message, lang)]),
  ) as T;
}
