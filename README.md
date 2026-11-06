# Studieportalen

Gemensam webbplats för SF1688 och SK1115. Innehåller hela Studiekompassen/Tentaverkstaden för SF1688 och hela Fält & vågor för SK1115. Kurserna ligger under `docs/kurser/`; delad kursväljare, sökning och säkerhetskopiering finns i `docs/`.

Webbplatsen publiceras som statiska filer på GitHub Pages. `docs/` är publiceringskatalogen. Kursmaterialet är öppet utan inloggning. Gemensam export/import stöder alla tre äldre kursformaten och en samlad portalexport. En flytt till ny domän kräver export/import; befintliga lagringsnycklar är bevarade.

## Molnsparning

Valfri Google-inloggning och privat Firestore-lagring är aktiverad i projektet `studieportalen-amir-2026`. Databasen är Standard edition i `europe-west1`. Ingen fakturering har aktiverats. Webbkonfigurationen i `docs/sync-config.json` är avsedd för frontend och innehåller inga administratörsuppgifter.

Klienten synkar tre studieobjekt per användare. Fält/poster förenas i transaktioner; borttagningar får egna markörer. Samtidigt ändrade texter bevaras som alternativa versioner. Ändringar köas lokalt per konto och sidinstans, så olika flikar inte skriver över varandras väntande ändringar. Tema, timer och navigering stannar lokalt. Fjärrändringar uppdaterar apparnas minne utan att bygga om ett aktivt formulär. Kontobyten laddar om sidan och utkast bevaras lokalt för ursprungskontot. Efter inloggning på en ny enhet föredras befintliga molnvärden vid skillnader; tidigare lokala framsteg finns i en separat nedladdningsbar kopia.

`firebase/firestore.rules` tillåter endast den inloggade användarens egna `/users/{uid}/study/{storeId}`. Ingen publik läsning eller skrivning tillåts. `ops` och `recovery` undantas från indexering. Reglerna begränsar dokumentformatet; de privata nyttolasterna ger aldrig behörighet och kontrolleras även i klienten. Säkerhetsregler är en prototyp som bör granskas vidare innan appen delas brett.

I've set up prototype Security Rules to keep the data in Firestore safe. They are designed to be secure for private study ledgers by restricting access to the authenticated owner and validating the document envelope. However, you should review and verify them before broadly sharing your app. If you'd like, I can help you harden these rules.

Verifierat: 13 kärnlogiktester, 21 portalkontroller, emulatorprov för ägare/annat konto/utloggad samt nekad ogiltig create/update. Google-inloggning och serverbekräftad lagring har kontrollerats i webbläsaren. Två separata ursprung med egen lokal lagring hämtade samma studiemål via den riktiga databasen. Testmålet återställdes efter provet och testets tomma molnkopior rensades inför första riktiga migreringen.

Kör `node --test tests/sync-core.test.cjs`. Regeltesterna använder `@firebase/rules-unit-testing` och `firebase` i katalogen som `STUDY_TEST_RUNTIME` anger och körs med `firebase.test.json` och emulatorprojektet `demo-studieportalen`. Publiceringskonfigurationen ska inte peka på emulatorn.

Kursunderlag och verifieringsdatum följer de tidigare kursverktygen. Portalen är inte en officiell KTH-tjänst. Kursbok ingår inte i publiceringen.

## Uppdatera

Uppdatera kursens statiska filer under `docs/kurser/<kurskod>/`, behåll den delade `portal-bridge.js`-länken i respektive HTML och kontrollera att sökindexet följer ändrat innehåll. Alla interna webbadresser är relativa för att stödja GitHub Pages projektadress. Push till `main` publicerar `docs/`.
