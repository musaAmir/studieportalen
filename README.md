# Studieportalen

Gemensam webbplats för SF1688 och SK1115. Innehåller hela Studiekompassen/Tentaverkstaden för SF1688 och hela Fält & vågor för SK1115. Kurserna ligger under `docs/kurser/`; delad kursväljare, sökning och säkerhetskopiering finns i `docs/`.

Webbplatsen publiceras som statiska filer på GitHub Pages. `docs/` är publiceringskatalogen. Ingen inloggning eller serverdatabas används. Anteckningar, markeringar och provresultat sparas endast lokalt i webbläsaren. Gemensam export/import stöder alla tre äldre kursformaten och en samlad portalexport. En flytt till ny domän kräver export/import; befintliga lagringsnycklar är bevarade.

Kursunderlag och verifieringsdatum följer de tidigare kursverktygen. Portalen är inte en officiell KTH-tjänst. Kursbok ingår inte i publiceringen.

## Uppdatera

Uppdatera kursens statiska filer under `docs/kurser/<kurskod>/`, behåll den delade `portal-bridge.js`-länken i respektive HTML och kontrollera att sökindexet följer ändrat innehåll. Alla interna webbadresser är relativa för att stödja GitHub Pages projektadress. Push till `main` publicerar `docs/`.
