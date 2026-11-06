# Studieportalen

Gemensam webbplats för SF1688 och SK1115. Innehåller hela Studiekompassen/Tentaverkstaden för SF1688 och hela Fält & vågor för SK1115. Kurserna ligger under `docs/kurser/`; delad kursväljare, sökning och säkerhetskopiering finns i `docs/`.

Webbplatsen publiceras som statiska filer på GitHub Pages. `docs/` är publiceringskatalogen. Kursmaterialet är öppet utan inloggning. Gemensam export/import stöder alla tre äldre kursformaten och en samlad portalexport. En flytt till ny domän kräver export/import; befintliga lagringsnycklar är bevarade.

## Molnsparning (förberedd, inte aktiverad)

`docs/sync-config.json` har `enabled: false`. Framsteg sparas därför fortfarande endast i webbläsaren, både i förhandsversionen och på den nuvarande publicerade sidan. Inget Firebase-projekt har skapats eller anslutits ännu. Före aktivering behövs Google-anslutningen, privat Firestore-databas, Google som inloggningsmetod, auktoriserad domän `musaamir.github.io`, publicerad regelkonfiguration och riktig SDK-konfiguration. Materialet ska fortsätta fungera utan konto.

Den valfria klienten synkar tre studieobjekt per användare. Fält/poster förenas i transaktioner; borttagningar får egna markörer. Samtidigt ändrade texter bevaras som alternativa versioner. Ändringar köas lokalt per konto och sidinstans, så olika flikar inte skriver över varandras väntande ändringar. Tema, timer och navigering stannar lokalt. Fjärrändringar uppdaterar apparnas minne utan att bygga om ett aktivt formulär. Kontobyten laddar om sidan och utkast bevaras lokalt för ursprungskontot.

`firebase/firestore.rules` tillåter endast den inloggade användarens egna `/users/{uid}/study/{storeId}`. Ingen publik läsning eller skrivning tillåts. `ops` och `recovery` undantas från indexering. Aktivera inte fakturering som del av denna funktion.

Kärnlogiken verifieras med `node --test tests/sync-core.test.cjs`. Nätklient, Google-inloggning och databasregler måste dessutom testas med den anslutna tjänsten innan `enabled` sätts till `true`; dessa slutkontroller är ännu inte gjorda.

Kursunderlag och verifieringsdatum följer de tidigare kursverktygen. Portalen är inte en officiell KTH-tjänst. Kursbok ingår inte i publiceringen.

## Uppdatera

Uppdatera kursens statiska filer under `docs/kurser/<kurskod>/`, behåll den delade `portal-bridge.js`-länken i respektive HTML och kontrollera att sökindexet följer ändrat innehåll. Alla interna webbadresser är relativa för att stödja GitHub Pages projektadress. Push till `main` publicerar `docs/`.
