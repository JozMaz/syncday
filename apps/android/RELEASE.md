# Syncday pro Android: co zbývá do vydání

Stav k 28. 11. 2026. Co aplikace umí a jak se spouští, je v [README.md](README.md).

Krátce: aplikace je funkčně skoro na úrovni iOS a celá je ověřená na
emulátoru proti lokálnímu API. Chybí hlavně věci, které jdou udělat jen
s tvými účty (Google Play, RevenueCat, Firebase), a pár změn serveru, které
nasadím až s tvým souhlasem.

---

## 1. Co musíš udělat ty (v tomhle pořadí)

### 1.1 Vývojářský účet Google Play

1. Otevři https://play.google.com/console/signup a přihlas se Google účtem,
   pod kterým má aplikace být. Ten účet už nejde přenést, tak vyber rozumně.
2. Zvol typ účtu:
   - **Osobní:** stačí ověřit totožnost (doklad).
   - **Organizace:** potřebuje číslo D-U-N-S; bez firmy vyber osobní.
3. Zaplať jednorázový poplatek 25 USD.
4. Projdi ověřením totožnosti. Může trvat i několik dní.

**Pozor:** osobní účet založený po 13. 11. 2023 musí aplikaci před vydáním
nejdřív otestovat v **uzavřeném testu s aspoň 12 testery po dobu 14 dní
v kuse**. Až potom jde požádat o produkční přístup. Testery si zajisti
dopředu (rodina, kamarádi, kdokoli s Androidem a Gmailem).

### 1.2 Klíč pro nahrávání (upload key)

V Terminálu, v kořeni repa (složka `keys/` je v gitu ignorovaná):

```bash
keytool -genkeypair -v -keystore keys/syncday-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Zeptá se na heslo a na jméno a organizaci (stačí jméno a CZ). Heslo si ulož
do správce hesel a do souboru `keys/syncday-upload.txt` (jen pro tebe, necommituje se).

**Soubor `.jks` ani heslo nikdy neztrať.** Bez nich nejde vydat aktualizaci.
Google sice umí upload klíč resetovat, ale trvá to.

Napiš mi, až to bude hotové. Napojím na to release build (`bundleRelease`).

### 1.3 Založení aplikace v Play Console

1. **Vytvořit aplikaci:**
   - název **Syncday**, výchozí jazyk čeština nebo angličtina (jak chceš);
   - **Aplikace**, **Zdarma** (předplatné v aplikaci to nevylučuje);
   - odsouhlas prohlášení.
2. ID balíčku bude **`com.josh.syncday`**. Nastaví se prvním nahraným
   buildem a **už nejde změnit**. Jestli chceš jiné, řekni mi to před prvním
   nahráním.
3. Sekce **Obsah aplikace** (App content), vyplň všechno:
   - **Zásady ochrany soukromí:** `https://getsyncday.com/privacy`
   - **Reklamy:** ne.
   - **Přístup k aplikaci:** „Všechny nebo některé funkce jsou omezené“.
     Zadej testovací e-mail a heslo pro recenzenty Googlu.
     **Založ na to nový účet** (např. `play-review@getsyncday.com`).
     `demo@getsyncday.com` patří App Review a nesahej na něj.
     Do poznámky napiš, že funkce Pro se aktivují předplatným, a pokud
     chceš, aby je recenzent viděl, zapni tomu účtu Pro v administraci.
   - **Hodnocení obsahu:** dotazník IARC. Kategorie „Nástroje / produktivita“,
     bez násilí a sexu, uživatelé spolu komunikují jen ve skupinách
     (oznámení), bez sdílení polohy.
   - **Cílová skupina:** 13+ nebo 18+. Nevybírej mladší, jinak se na
     aplikaci vztahují pravidla Families.
   - **Zpravodajská aplikace:** ne. **Vládní aplikace:** ne.
     **Finanční funkce:** žádné.
   - **Zdravotní funkce:** aplikace sleduje pití vody a kroky jako návyky,
     bez lékařských účelů. Vyber odpovídající „fitness / wellness“
     a nic medicínského.
   - **Bezpečnost údajů** (Data safety), viz odpovědi v části 4.
   - **Smazání účtu:** Play chce odkaz na web, kde jde o smazání požádat
     i bez aplikace. Použij `https://getsyncday.com/support`. Než to
     odešleš, doplním tam možnost poslat žádost e-mailem (viz část 2).
4. **Prohlášení o oprávněních:** po nahrání buildu se Play zeptá na
   `USE_EXACT_ALARM`. Vyber, že jde o **kalendář / plánovač, jehož hlavní
   funkcí jsou připomínky v přesný čas**. Kdyby to Google zamítl, dej mi
   vědět. Přepnu aplikaci na oprávnění, které si člověk povolí sám
   v nastavení; bez něj připomínky chodí s tolerancí asi minuty.
5. **Záznam v obchodě** (Store listing):
   - krátký popis (max. 80 znaků) a dlouhý popis (max. 4000): můžu je
     připravit podle webu a App Store;
   - ikona 512 × 512 PNG: vygeneruju z ikony aplikace;
   - grafika 1024 × 500: připravím;
   - aspoň 2 screenshoty telefonu: nafotím z aplikace stejně jako pro iOS;
   - kategorie **Produktivita**, kontakt `support@getsyncday.com`, web
     `https://getsyncday.com`.

### 1.4 První build a otisk podpisového klíče

1. Pošlu ti soubor `.aab`. Nahraješ ho do **Interní testování**
   (Testování → Interní testování → Vytvořit verzi) a přidáš se jako tester.
2. Po prvním nahrání otevři **Testování a vydání → Nastavení → Integrita
   aplikace → Podepisování aplikací** (App signing).
3. Zkopíruj mi **SHA-256 otisk klíče pro podepisování aplikace** (App
   signing key certificate, ne upload key). Bez něj se odkazy z e-mailů
   (pozvánky, reset hesla) neotevřou v aplikaci.

### 1.5 Předplatné (Google Play + RevenueCat)

Bez toho jde Pro na Androidu jen používat (koupené na iPhonu), ne koupit.

1. **Play Console → Zpeněžení → Produkty → Předplatná**, vytvoř dvě:
   - ID `syncday_pro`, základní plány `monthly` (99 Kč) a `yearly` (799 Kč),
     automatické obnovování;
   - ID `syncday_team`, základní plány `monthly` (249 Kč) a `yearly` (1 990 Kč).

   Ceny v Kč zadej ručně, ostatní měny nech Google přepočítat (nebo je
   zaokrouhli jako na iOS). ID se nedají smazat ani znovu použít, tak je
   před uložením zkontroluj.
2. **Google Cloud:**
   - vytvoř servisní účet podle návodu RevenueCat „Google Play Store service
     credentials“ (https://www.revenuecat.com/docs/service-credentials/creating-play-service-credentials);
   - stáhni JSON klíč a ulož ho jako `keys/revenuecat-play-service.json`;
   - v **Play Console → Uživatelé a oprávnění** pozvi e-mail servisního
     účtu s oprávněními „Zobrazit finanční údaje“ a „Spravovat objednávky
     a předplatná“.
3. **RevenueCat → Project → Apps → + New → Google Play Store:**
   - balíček `com.josh.syncday`, nahraj ten JSON;
   - zapni **Real-time developer notifications** podle průvodce
     v RevenueCat (vytvoří Pub/Sub téma, které pak vložíš do Play Console
     → Zpeněžení → Nastavení zpeněžení).
4. **RevenueCat → Products:** naimportuj Play produkty a přiřaď je ke
   stejným entitlementům jako na iOS (`pro` a `team`). V Offerings je přidej
   do stejných balíčků (měsíční a roční).
5. **RevenueCat → API keys:** zkopíruj veřejný klíč pro Play (začíná
   `goog_`) do `keys/revenuecat-android.txt`.
6. **Play Console → Nastavení → Testování licencí:** přidej svůj Gmail.
   Testovací nákupy pak nic nestojí.

   Server pustí testovací (sandboxové) nákupy jen účtům označeným v
   administraci jako tester, stejně jako u TestFlightu. Svůj testovací
   účet tam označ.

Pak mi napiš. Napojím RevenueCat SDK a obrazovku Pro jako na iOS.

### 1.6 Volitelné, ale doporučené

- **Firebase (push na Android):**
  - Bez toho Android neukáže upozornění, když ti někdo pošle oznámení do
    skupiny nebo změní společnou událost a aplikace je zavřená. Vlastní
    připomínky fungují i bez Firebase.
  - Postup: https://console.firebase.google.com → Přidat projekt (Analytics
    vypni) → Přidat aplikaci Android `com.josh.syncday` → stáhni
    `google-services.json` do `keys/`.
  - Pak Nastavení projektu → Servisní účty → **Vygenerovat nový soukromý
    klíč** a ulož ho jako `keys/firebase-admin.json`.
- **Přihlášení přes Google:** hodí se hlavně lidem, kteří se na iPhonu
  registrovali přes Apple a nemají heslo. Potřebuje OAuth klienty v Google
  Cloud (webový a androidí s otiskem SHA-1). Projdeme to spolu, až na to
  dojde.

---

## 2. Co udělám já

Hned (jen kód aplikace, bez serveru):

- Release build podepsaný tvým upload klíčem (`bundleRelease`), po bodě 1.2.
- Ikona 512, grafika 1024 × 500, screenshoty a texty do obchodu.
- Ověřit na emulátoru widget Návyky a náhledy widgetů ve výběru (na
  přetíženém emulátoru se to minule nepovedlo).
- Krok „kalendář“ v onboardingu, jako má iOS.
- Kroky z Health Connect (obdoba Apple Health u návyku Kroky).
- Baseline Profile pro rychlejší první spuštění.

Po tvém souhlasu (mění živé API nebo web, které používá i aplikace z App Store):

- **Web:** na `getsyncday.com/support` doplnit, že o smazání účtu jde
  požádat i e-mailem z adresy účtu, a že předplatné z Google Play se ruší
  v Google Play. Potřeba pro Play.
- **API:** `/.well-known/assetlinks.json` s otiskem z bodu 1.4 a úprava
  záložní stránky `/l/...`, aby nemluvila jen o iPhonu a App Store. Jen
  přidané věci, iOS se nezmění.
- **API:** push přes FCM pro Android, až bude Firebase (1.6). Jen přidané
  věci, APNs zůstane, jak je.
- **API:** přihlášení přes Google, pokud ho budeš chtít.

Po bodu 1.5: RevenueCat SDK v aplikaci, obrazovka Pro (paywall), obnovení
nákupu, zrušení předplatného přes Google Play.

---

## 3. Co aplikace zatím neumí

- Koupit Pro (předplatné koupené na iPhonu ale funguje).
- Přihlášení přes Apple nebo Google, jen e-mail a heslo.
- Upozornění na cizí změny ve skupině při zavřené aplikaci (čeká na FCM).
- Otevírání `https` odkazů z e-mailů (čeká na assetlinks). Pozvánky přes
  `syncday://` fungují.
- Kroky z Health Connect, krok s kalendářem v onboardingu.
- Ověření na skutečném Android telefonu. Všechno je zatím zkoušené na
  emulátoru (Android 16). Jestli máš nebo seženeš Android telefon, stačí
  zapnout ladění přes USB a spustit `./gradlew :app:installDebug`.

---

## 4. Užitečné informace

### Identifikátory a adresy

| Co | Hodnota |
|---|---|
| ID balíčku | `com.josh.syncday` |
| Minimální Android | 8.0 (API 26) |
| Cílové API | 36 (Android 16) |
| API | `https://syncday-api.joz-maz-work.workers.dev` |
| Zásady soukromí | `https://getsyncday.com/privacy` |
| Podpora | `https://getsyncday.com/support`, `support@getsyncday.com` |
| Odkazy z e-mailů | `https://syncday-api.joz-maz-work.workers.dev/l/<invite\|reset\|verify\|email>#<token>` |
| Starý formát pozvánek | `syncday://invite/<token>` |

### Oprávnění a proč je aplikace chce

| Oprávnění | Proč | Kdy se ptá |
|---|---|---|
| `POST_NOTIFICATIONS` | připomínky, návyky, souhrn, Focus | při uložení události nebo návyku s připomínkou |
| `USE_EXACT_ALARM` | připomínky přesně na minutu | nikdy (udělí se samo, Play ho kontroluje) |
| `READ_CALENDAR` | události z kalendáře telefonu v Dnes | jen když ho v Nastavení zapneš |
| `RECEIVE_BOOT_COMPLETED` | po restartu znovu naplánovat připomínky | nikdy |
| `POST_PROMOTED_NOTIFICATIONS` | odpočet ve stavovém řádku na Androidu 16 | nikdy |
| `INTERNET` | synchronizace | nikdy |

### Odpovědi do Bezpečnosti údajů (Data safety)

- **Sbírá aplikace data?** Ano.
- **Sdílí je s třetími stranami?** Ne. RevenueCat a hosting jsou zpracovatelé
  jménem Syncday, a to Google za sdílení nepovažuje.
- **Šifrování při přenosu:** ano (HTTPS).
- **Smazání:** ano. V aplikaci (Nastavení → Profil → Smazat účet) i přes
  žádost na webu.
- **Sbírané typy dat** (všechny „nutné pro funkci aplikace“ a „správu účtu“,
  nic pro reklamu ani analytiku):
  - Osobní údaje: **jméno**, **e-mailová adresa**.
  - Fotky: **profilová fotka** (volitelné).
  - Aktivita v aplikaci: **jiný obsah vytvořený uživatelem** (plány,
    návyky, poznámky, oznámení ve skupinách).
  - ID zařízení nebo jiná ID: **identifikátor instalace** pro synchronizaci.
  - Po zapnutí plateb: **historie nákupů** (přes RevenueCat).
- **Kalendář telefonu** se nesbírá. Čte se jen v telefonu a nikam se
  neposílá, takže se do formuláře neuvádí.

### Lokální testování (pro mě i pro tebe)

- **Testovací účty v lokální databázi:** `android.test@example.com`
  a `invitee.test@example.com`. Hesla jsou v
  `keys/android-local-test-accounts.txt`. Existují jen na tomhle Macu,
  produkce o nich neví.
- V lokální databázi má testovací účet zapnuté Pro, aby šly vyzkoušet
  funkce Pro.
- Na emulátoru je testovací kalendář „Osobní“ se dvěma událostmi.

### Rozhodnutí, která platí jen pro Android

Popsaná v README v sekci „Where Android differs from iOS on purpose“.
Ve zkratce:

- připomínky plánuje telefon sám (server posílá push jen na iPhone);
- obdoba Live Activity je průběžná notifikace s odpočtem;
- widgety jsou přes Glance;
- funkce Pro, které nejdou koupit, vysvětlí dialog místo paywallu.
