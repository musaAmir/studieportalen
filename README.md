# Studieportalen

Gemensam webbplats för SF1688, SK1115 och IS1500. Innehåller hela Studiekompassen/Tentaverkstaden för SF1688, hela Fält & vågor för SK1115 och studieplan, övningsgenerator och övningstenta för IS1500. Kurserna ligger under `docs/kurser/`; delad kursväljare, sökning och säkerhetskopiering finns i `docs/`.

Webbplatsen publiceras som statiska filer på GitHub Pages. `docs/` är publiceringskatalogen. Kursmaterialet är öppet utan inloggning. Gemensam export/import stöder alla tre äldre kursformaten och en samlad portalexport. En flytt till ny domän kräver export/import; befintliga lagringsnycklar är bevarade.

## Molnsparning

Valfri Google-inloggning och privat Firestore-lagring är aktiverad i projektet `studieportalen-amir-2026`. Databasen är Standard edition i `europe-west1`. Ingen fakturering har aktiverats. Webbkonfigurationen i `docs/sync-config.json` är avsedd för frontend och innehåller inga administratörsuppgifter.

Klienten synkar tre studieobjekt per användare. Fält/poster förenas i transaktioner; borttagningar får egna markörer. Samtidigt ändrade texter bevaras som alternativa versioner. Ändringar köas lokalt per konto och sidinstans, så olika flikar inte skriver över varandras väntande ändringar. Tema, timer och navigering stannar lokalt. Fjärrändringar uppdaterar apparnas minne utan att bygga om ett aktivt formulär. Kontobyten laddar om sidan och utkast bevaras lokalt för ursprungskontot. Efter inloggning på en ny enhet föredras befintliga molnvärden vid skillnader; tidigare lokala framsteg finns i en separat nedladdningsbar kopia.

`firebase/firestore.rules` tillåter endast den inloggade användarens egna `/users/{uid}/study/{storeId}`. Ingen publik läsning eller skrivning tillåts. `ops` och `recovery` undantas från indexering. Reglerna begränsar dokumentformatet; de privata nyttolasterna ger aldrig behörighet och kontrolleras även i klienten. Säkerhetsregler är en prototyp som bör granskas vidare innan appen delas brett.

I've set up prototype Security Rules to keep the data in Firestore safe. They are designed to be secure for private study ledgers by restricting access to the authenticated owner and validating the document envelope. However, you should review and verify them before broadly sharing your app. If you'd like, I can help you harden these rules.

Verifierat: 13 kärnlogiktester, 21 portalkontroller, emulatorprov för ägare/annat konto/utloggad samt nekad ogiltig create/update. Google-inloggning och serverbekräftad lagring har kontrollerats i webbläsaren. Två separata ursprung med egen lokal lagring hämtade samma studiemål via den riktiga databasen. Testmålet återställdes efter provet och testets tomma molnkopior rensades inför första riktiga migreringen.

Kör `node --test tests/sync-core.test.cjs tests/content.test.cjs tests/is1500-drills.test.cjs tests/sk1115-drills.test.cjs tests/themes.test.cjs tests/offline.test.cjs`. Sidtesterna `tests/dates-dom.test.cjs`, `tests/themes-dom.test.cjs`, `tests/is1500-dom.test.cjs` och `tests/sk1115-dom.test.cjs` använder `jsdom` i katalogen som `STUDY_TEST_RUNTIME` anger. Regeltesterna använder `@firebase/rules-unit-testing` och `firebase` i katalogen som `STUDY_TEST_RUNTIME` anger och körs med `firebase.test.json` och emulatorprojektet `demo-studieportalen`. Publiceringskonfigurationen ska inte peka på emulatorn. `tests/browser.test.cjs` öppnar sidorna i Chromium i mobilstorlek och utan server. Den behöver sökvägen till `playwright-core` i `STUDY_PLAYWRIGHT` och blockerar alla andra adresser, även databasen.

Kursunderlag och verifieringsdatum följer de tidigare kursverktygen. Portalen är inte en officiell KTH-tjänst. Kursbok ingår inte i publiceringen.

## Övningsgeneratorerna

`docs/drill-core.js` är gemensam för IS1500 och SK1115: slumpfrö, talformat, rättning och förklaringar av kända fel. Ett fält kan ha `traps`, par av felaktigt värde och förklaring. En flervalsfråga har en förklaring (`why`) per alternativ. En uppgift där en fälla skulle räknas som rätt dras om.

I SK1115 finns uppgifterna i `docs/kurser/sk1115/drills.js` och sidan "Formelval & fällor" i `drills-view.js`. Varje typ hör till ett metodblad i `methods.json`. Resultaten sparas under `drills` i det befintliga studieobjektet `sk1115` och synkas med det, utan ändrade regler.

### IS1500

`docs/kurser/is1500/drills.js` innehåller uppgifterna, rättningen och lösningarna utan koppling till sidan. Samma typ och samma frö ger alltid samma uppgift. `course.js` visar dem och sparar antal försök och antal rätt på första försöket under `drills` i `is1500-study-v1`. En ny uppgiftstyp läggs till i listan `types`. Testerna räknar om svaren med en egen metod för 400 frön per typ, så en ny typ behöver ett eget sådant test.

IS1500 ingår inte i molnsparningen. Det kräver ett nytt studieobjekt i `docs/sync-core.js` och en ny tillåten `storeId` i `firebase/firestore.rules`.

## Offline

`docs/sw.js` sparar startsidan, IS1500 och SK1115 i webbläsaren vid första besöket, cirka 1,3 MB. Nätet används alltid först, och kopian tar över om nätet saknas eller inte svarar på fyra sekunder. Inloggning och molnsparning berörs inte. SF1688, PDF:er och gamla tentor sparas först när de har öppnats. En ny fil som sidorna behöver ska läggas till i `FILES`, annars faller `tests/offline.test.cjs`. Byt versionsnumret i `CACHE` när en fil tas bort eller byter namn.

## Färgteman

Knappen "Tema" finns på alla sidor. Valet sparas i `study-theme` på enheten, följer med i portalens export och synkas inte till molnet. Utan val följer sidan enhetens läge. Färgerna står i `docs/themes.css` och listan över teman i `SKINS` i `docs/theme.js`. Stilmallarna skriver `var(--t-namn, egen färg)`, så temat Original är sidornas egna färger. Utskrifter är alltid ljusa.

Ett nytt tema är ett block i `themes.css` och en rad i `SKINS`. `tests/themes.test.cjs` kontrollerar att blocket är komplett, att all text når kontrasten 4,5:1 och att ingen stilmall har en färg som teman inte kan ändra.

## Uppdatera

Uppdatera kursens statiska filer under `docs/kurser/<kurskod>/`, behåll den delade `portal-bridge.js`-länken i respektive HTML och kontrollera att sökindexet följer ändrat innehåll. Alla interna webbadresser är relativa för att stödja GitHub Pages projektadress. Push till `main` publicerar `docs/`.
