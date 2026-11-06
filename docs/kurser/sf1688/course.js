'use strict';
const SRC={
 course:'https://www.kth.se/student/kurser/kurs/SF1688/',
 syllabus:'https://www.kth.se/student/kurser/kurs/kursplan/SF1688-20192.pdf?lang=sv',
 criteria:'https://canvas.kth.se/courses/65008/files/10496249/download',
 exam:'https://canvas.kth.se/courses/65008/pages/beskrivning-av-tentamen',
 seminars:'https://canvas.kth.se/courses/65008/pages/seminarier',
 lectures:'https://canvas.kth.se/courses/65008/pages/forelasningar-och-ovningar-3',
 old:'https://canvas.kth.se/courses/65008/pages/gamla-tentor-2',
 schedule:'https://cloud.timeedit.net/kth/web/public01/s.html?p=20261104-20270630&sid=10&object=SF1688',
 registration:'https://www.kth.se/2.237/tentaperioder-1.278515',
 ladok:'https://student.ladok.se/'};
const MODULES=[
 {id:'sprak',n:'00',title:'Notation och bevis',lecture:'Genomgående',reading:'OmBevisD3_2026',why:'Läs symbolerna snabbt och ge rätt skäl i varje rad.',
  core:['Översätt ∀, ∃, ⇒ och ⇔. Negera ”för alla” genom att hitta ett motexempel.','Skriv bevis i ordningen antagande → metod → slutsats. Särskilj existens från entydighet.','Använd direkt bevis, kontraposition, motsägelse eller induktion där metoden passar.'],
  formula:'$A\\Rightarrow B$ är ekvivalent med $\\neg B\\Rightarrow\\neg A$.',
  example:'Om $n^2$ är jämnt så är $n$ jämnt: om $n=2k+1$ blir $n^2=2(2k^2+2k)+1$ udda. Det är kontraposition.',
  p2:'Bryt upp problem i vad som måste visas och vad som räcker. Leta efter en invariant, ett extremt objekt eller ett motexempel innan du räknar.'},
 {id:'grafer',n:'01',title:'Grafer och matchningar',lecture:'F1–F6',reading:'Rekap 1–6 · Biggs 15, 17',why:'Från grader och träd till planära grafer, färgning och matchning.',
  core:['Räkna grader och vandringar. Isomorfier bevarar bland annat grader, grannskap och cykler. Potensen av grannmatrisen räknar vandringar av given längd.','Träd: sammanhängande och cykelfritt, med $m=n-1$. Eulerkrets: alla kanter en gång; Hamiltoncykel: alla noder en gång.','Kromatiskt polynom via borttagning och kontraktion. För planäritet: Euler, kantgränser, Kuratowski; för positiva svar, ge en inbäddning.','Bipartita grafer, Hall, transversaler och alternerande stigar. Fördjupning: dualgraf, kantfärgning och latinska kvadrater.'],
  formula:'$\\sum_v\\deg v=2m$; $n-m+f=2$ för en sammanhängande plan inbäddning; $|N(S)|\\ge |S|$ för alla $S\\subseteq X$ i Hall.',
  example:'En enkel sammanhängande bipartit planär graf med minst tre noder har $m\\le 2n-4$. För $K_{3,3}$ skulle $9\\le 8$ krävas, vilket är omöjligt.',
  p2:'Gå från observation till bevis: formulera nödvändiga villkor, visa att de verkligen räcker där det krävs och skilj mellan grafen och en vald ritning.'},
 {id:'permutationer',n:'02',title:'Permutationer',lecture:'F7–F8',reading:'Rekap 7–8 · Biggs 10, 12',why:'Räkna med cykler, sammansättningar och omnamning.',
  core:['Översätt tabell ↔ disjunkta cykler; följ höger faktor först i produkten.','Inversen vänder cyklerna; ordning är minsta gemensamma multipel av cykellängderna. Paritet fås av antal transpositioner.','Konjugering döper om elementen. Samma cykeltyp, inklusive fixpunkter, karakteriserar konjugering i $S_n$. Använd partitioner för att beskriva typerna.'],
  formula:'$\\operatorname{sgn}(\\sigma)=(-1)^{n-c}$ där $c$ räknar alla cykler, inklusive fixpunkter.',
  example:'$(1\\ 2\\ 3)(4\\ 5)$ har ordning $\\operatorname{lcm}(3,2)=6$ och udda paritet: $2+1=3$ transpositioner.',
  p2:'Konstruera själva omnamningen för konjugering eller härled en räknemetod från cykelstrukturen. Samma ordning räcker inte som argument.'},
 {id:'grupper',n:'03',title:'Grupper och symmetrier',lecture:'F9–F12, F15',reading:'Rekap 9–12, 15 · Biggs 20',why:'Se sambandet mellan ordning, sidoklasser och hur symmetrier verkar.',
  core:['Formulera gruppaxiomen för en specificerad operation. Visa delgrupp med icke-tomhet och $ab^{-1}\\in H$ för alla $a,b\\in H$.','Generera cykliska grupper, räkna elementordningar och bygg vänster- och högersidoklasser. Lagrange: delgruppens ordning delar gruppens i ändliga grupper.','Gruppverkan: bana, stabilisator, fixmängd. Burnside räknar banor genom att medelvärdesbilda antalet fixpunkter för varje gruppelement.'],
  formula:'$|Gx|=|G|/|G_x|$ för ändliga $G$; $\\#\\text{banor}=|G|^{-1}\\sum_{g\\in G}|\\operatorname{Fix}(g)|$.',
  example:'Med rotationsgruppen på tre platser och två färger får identiteten $2^3=8$ fixerade färgningar; de två 3-cyklerna har $2$ var. Antal banor: $(8+2+2)/3=4$.',
  p2:'Skriv ut vilken grupp som verkar på vilken mängd. Färgningar fixerade av en positionspermutation är konstanta på dess cykler; eventuella extra krav måste sedan räknas in.'},
 {id:'modular',n:'04',title:'Modulär aritmetik',lecture:'F13–F14',reading:'Rekap 13–14 · Kinesiska restsatsen',why:'Hitta inverser, lös kongruenser och motivera potensreduktion.',
  core:['Euklides algoritm ger gcd. Utökade Euklides ger Bézout och en invers modulo $n$ precis när gcd är 1.','Kongruensen $ax\\equiv b\\pmod n$ kan lösas om och endast om $\\gcd(a,n)$ delar $b$. CRT kombinerar parvis relativt prima moduler till en unik klass modulo produkten.','Beräkna Eulers $\\varphi$ och Möbius $\\mu$ från primtalsfaktorerna. Kontrollera enhetsvillkoret innan Eulers sats eller Fermats lilla sats används för exponentreduktion.'],
  formula:'$\\varphi(n)=n\\prod_{p\\mid n}(1-1/p)$; $a^{\\varphi(n)}\\equiv1\\pmod n$ om $\\gcd(a,n)=1$.',
  example:'$5x\\equiv1\\pmod{12}$ ger $x\\equiv5$ eftersom $25=2\\cdot12+1$. I CRT ger $x\\equiv2\\pmod3$ och $x\\equiv3\\pmod5$ svaret $x\\equiv8\\pmod{15}$.',
  p2:'Sök ett uttryck som blir enklare modulo varje primtal eller primtalspotens. Skilj mellan en lösning, alla lösningar och unikhet modulo rätt modul.'},
 {id:'kroppar',n:'05',title:'Polynom och ändliga kroppar',lecture:'F16–F18',reading:'Rekap 16–18 · polynom18-1',why:'Räkna i kvotringar och förstå när de faktiskt är kroppar.',
  core:['Ring, kropp, enhet och nolldelare. I en kropp har varje nollskilt element en multiplikativ invers.','Dividera över rätt koefficientkropp, kör polynom-Euklides och normalisera gcd till moniskt polynom. En grad 2 eller 3 utan rot är irreducibel; rottest räcker inte i högre grad.','I $\\mathbb F_p[x]/(f)$ reducerar du både koefficienter mod $p$ och polynom mod $f$. Kropp precis när $f$ är irreducibelt (för $\\deg f\\ge1$); storlek $p^{\\deg f}$.','Den multiplikativa gruppen är cyklisk, av storlek $q-1$. Primitivitet kräver ordning $q-1$ för ett nollskilt element, inte bara att dess definierande polynom är irreducibelt.'],
  formula:'$\\mathbb F_q^\\times\\cong C_{q-1}$; för $a\\in\\mathbb F_q^\\times$, testa $a^{(q-1)/\\ell}\\ne1$ för varje primtal $\\ell\\mid(q-1)$.',
  example:'Över $\\mathbb F_3$ saknar $x^2+1$ rot, så $F=\\mathbb F_3[x]/(x^2+1)$ är en kropp. Sätt $\\alpha=[x]$. Då är $\\alpha^2=2$ och $(\\alpha+1)(\\alpha+2)=\\alpha^2+2=1$.',
  p2:'Faktorisera över rätt kropp, koppla rötter till ordning och motivera vilka faktorer som verkligen är irreducibla.'},
 {id:'rsa',n:'06',title:'RSA och primalitet',lecture:'F19',reading:'Slides 19 · RSA-krypto',why:'Knyt samman modulär aritmetik, nycklar och motivering.',
  core:['För $n=pq$ med olika primtal är $\\varphi(n)=(p-1)(q-1)$. Välj $e$ relativt primt med $\\varphi(n)$ och räkna $d$ som dess invers modulo $\\varphi(n)$.','Kryptering och dekryptering tar potenser modulo $n$. Använd snabb exponentiering.','För korrekthet även när meddelandet delar faktor med $n$: resonera separat modulo $p$ och $q$, sedan CRT. Fermat kan ge vittne för sammansatt tal; ett lyckat test bevisar inte primalitet.'],
  formula:'$ed\\equiv1\\pmod{\\varphi(n)}$, $c\\equiv m^e\\pmod n$, $m\\equiv c^d\\pmod n$.',
  example:'$p=5,q=11,e=3$ ger $n=55,\\varphi(n)=40,d=27$ eftersom $81\\equiv1\\pmod{40}$.',
  p2:'Gör CRT-argumentet explicit, och visa varför kandidater till nyckel eller exponent uppfyller alla villkor.'},
 {id:'koder',n:'07',title:'Binära linjära koder',lecture:'F20',reading:'Rekap 20 · Slides 20',why:'Gå från matris till felrättning och kodkonstruktion.',
  core:['Arbeta över $\\mathbb F_2$. En kontrollmatris $H$ ger koden $\\ker H$ och syndromet $Hr^T$ för mottaget ord $r$.','Distansen i en linjär kod är minsta vikten för ett nollskilt kodord. Parvis olika nollskilda kolonner ger distans minst 3 och möjlighet att rätta ett fel.','Matcha syndrom mot kolonn och kontrollera det korrigerade ordet. Rang, inte antal rader, avgör dimensionen. Nollsyndrom betyder kodord, inte alltid felfri överföring.'],
  formula:'$|C|=2^{n-\\operatorname{rang}H}$; rätta $t$ fel om $d_{\\min}\\ge 2t+1$.',
  example:'Om $Hr^T$ är kolonn 4 vänder du bit 4 vid antagande om högst ett fel, eftersom syndromet för $r+e_4$ blir 0.',
  p2:'Bygg $H$ från villkor på kolonnkombinationer. Bevisa först att rang, antal kodord och distansvillkor är förenliga, verifiera därefter din konstruktion.'}
];
const WEEKS = [
  {
    label: 'Starta', title: 'Diagnos & grafer', why: 'Hitta luckorna och börja med den återkommande grafuppgiften.',
    tasks: [
      ['15 min', 'Välj fyra T-delfrågor från oktober 2024. Skriv svar med stängda anteckningar.', 'verkstad/assets/okt24.pdf#page=1', 'Du har rättat svaren och skrivit vilka definitioner eller villkor som saknades.'],
      ['50 min', 'Lös oktober 2024, P1 uppgift 5 om valenser och regioner.', 'verkstad/index.html?view=exams&paper=okt24#case-okt24-5', 'Du kan ställa upp valenssumman och Eulers formel och kontrollera nod- och kantantalet.'],
      ['55 min', 'Försök på december 2025, P2 uppgift 9 om valenser och cykler.', 'p2/dec25/9', 'Du kan förklara hur ett villkor på valenser används i beviset, med stöd av kontrollpunkterna.']
    ]
  },
  {
    label: 'Bygg', title: 'Permutationer & grupper', why: 'Träna de två typerna som delar på P1-uppgift 6.',
    tasks: [
      ['40 min', 'Lös december 2023, P1 uppgift 6 om invers, produkt och ordning.', 'verkstad/index.html?view=exams&paper=dec23#case-dec23-6', 'Du räknar produkten med höger faktor först och kontrollerar ordningen med cykellängderna.'],
      ['50 min', 'Lös december 2024, P1 uppgift 6 om vänstersidoklasser.', 'verkstad/index.html?view=exams&paper=dec24#case-dec24-6', 'Dina sidoklasser täcker gruppen utan överlapp och antalet stämmer med Lagrange.'],
      ['45 min', 'Försök på oktober 2023, P2 uppgift 11 med Burnside.', 'p2/okt23/11', 'Du anger gruppen, mängden den verkar på och hur du räknar fixpunkterna.']
    ]
  },
  {
    label: 'Bygg', title: 'Kongruenser & RSA', why: 'Gör invers och CRT till rutiner som du kan använda i flera delar av tentan.',
    tasks: [
      ['45 min', 'Lös december 2024, P1 uppgift 7 med tre kongruenser.', 'verkstad/index.html?view=exams&paper=dec24#case-dec24-7', 'Du kontrollerar lösningen i alla tre kongruenser och anger rätt modul för alla lösningar.'],
      ['40 min', 'Lös december 2024, P1 uppgift 8 om RSA-nycklar.', 'verkstad/index.html?view=exams&paper=dec24#case-dec24-8', 'Du motiverar valet av e och räknar inversen d med Bézout.'],
      ['45 min', 'Försök på december 2025, P2 uppgift 10 med Fermatreduktion.', 'p2/dec25/10', 'Du behandlar nollfallet modulo varje primtal och kombinerar slutsatserna med CRT.']
    ]
  },
  {
    label: 'Bygg', title: 'Kroppar & koder', why: 'Träna de två reduktionerna i polynomräkning och rutinen för syndrom.',
    tasks: [
      ['55 min', 'Lös oktober 2023, P1 uppgift 7 om polynom-gcd och faktorisering.', 'verkstad/index.html?view=exams&paper=okt23#case-okt23-7', 'Du får en monisk gcd och motiverar att de efterfrågade faktorerna är irreducibla.'],
      ['45 min', 'Lös oktober 2024, P1 uppgift 8 om syndrom och felrättning.', 'verkstad/index.html?view=exams&paper=okt24#case-okt24-8', 'Du skiljer nollsyndrom, en kolonn och ett syndrom som inte kan förklaras av ett enda fel.'],
      ['50 min', 'Försök på oktober 2023, P2 uppgift 10 om polynominvers.', 'p2/okt23/10', 'Du kan använda polynom-Euklides och kontrollera svaret genom multiplikation i kvotkroppen.']
    ]
  },
  {
    label: 'Blanda', title: 'Blandad repetition & P2-val', why: 'Byt från ämnesblock till blandade uppgifter.',
    tasks: [
      ['45 min', 'Repetera hela T-delen från oktober 2023 med stängda anteckningar.', 'verkstad/assets/okt23.pdf#page=1', 'Du har rättat samtliga tolv delfrågor. Sikta på minst 10/12 i träningen och skriv om de svar som tappade poäng.'],
      ['65 min', 'Repetera oktober 2023, P1 uppgift 5–8 utan facit.', 'verkstad/assets/okt23.pdf', 'Du har bedömt alla fyra uppgifter och gjort om den svagaste. Sikta på minst 10/12 i träningen.'],
      ['50 min', 'Försök på oktober 2024, P2 uppgift 9 om sidoklasser. Välj sedan kvotringar i C-urvalet om du hinner.', 'p2/okt24/9', 'Du har skrivit egna delresultat, rättat dem och valt vilken av de två metoderna du behöver repetera.']
    ]
  },
  {
    label: 'Vässa', title: 'Genrep & riktad omträning', why: 'Lägg genrepet nära tentan med tid kvar för att rätta.',
    tasks: [
      ['5 timmar', 'Skriv ett helt orört originalprov under tentans villkor. Oktober 2025 är föreslaget om du har sparat det.', 'verkstad/assets/okt25.pdf', 'Du har genomfört passet under tid. Välj ett annat prov i tentabiblioteket om du redan sett lösningarna.'],
      ['60 min', 'Rätta genrepet och registrera T, P1 och P2 separat.', 'tenta', 'Resultatet är sparat och du vet vilken del som behöver nästa pass. Prioritera T eller P1 om någon ligger under 9.'],
      ['60 min', 'Gör om två eller tre missade uppgifter från tomt papper. Välj dem från din felanteckning.', 'tenta', 'Du kan skriva lösningarna utan facit och förklara vilka steg som ändrades. Dagen före tentan räcker en kort repetition.']
    ]
  }
];

const FOUNDATION_TASKS = {
  '0-2': ['55 min', 'Lös december 2023, P1 uppgift 5. Räkna själv före facit och gör sedan om stegen utan stöd.', 'verkstad/index.html?view=exams&paper=dec23#case-dec23-5', 'Du kan gå från givna valensandelar och regionantal till nod- och kantantal.'],
  '1-2': ['45 min', 'Lös oktober 2024, P1 uppgift 6 om automorfier, bana och stabilisator.', 'verkstad/index.html?view=exams&paper=okt24#case-okt24-6', 'Du kan skilja mellan en automorfi, en bana av färgningar och en stabilisator.'],
  '2-2': ['45 min', 'Lös december 2023, P1 uppgift 8 där RSA känns igen från ett potensuttryck.', 'verkstad/index.html?view=exams&paper=dec23#case-dec23-8', 'Du hittar rätt inversmodul och kontrollerar att exponenten uppfyller villkoret.'],
  '3-2': ['50 min', 'Lös december 2023, P1 uppgift 7 om en kvotkropp och ett primitivt element.', 'verkstad/index.html?view=exams&paper=dec23#case-dec23-7', 'Du reducerar både koefficienter och potenser och skiljer elementets ordning från kroppens storlek.'],
  '4-2': ['50 min', 'Gör om den svagaste P1-uppgiften från repetitionspasset och repetera motsvarande T-begrepp.', 'verkstad/index.html?view=exams&paper=okt23', 'Du kan skriva både metoden och de definitioner den bygger på utan att titta på facit.']
};
const PAPERS=[
 ['dec25','16 dec 2025',10479861,10479856,'dec25.pdf','dec25s.pdf'],
 ['okt25','17 okt 2025',10479857,10632899,'okt25.pdf','okt25s.pdf'],
 ['dec24','17 dec 2024',10479812,10479813,'dec24.pdf','dec24s.pdf'],
 ['okt24','18 okt 2024',10479887,10479845,'okt24.pdf','okt24s.pdf'],
 ['dec23','19 dec 2023',10479883,10479882,'dec23.pdf','dec23s.pdf'],
 ['okt23','20 okt 2023',10479872,10479886,'okt23.pdf','okt23s.pdf'],
 ['dec22','20 dec 2022',10479875,10479868],
 ['okt22','20 okt 2022',10479899,10479894],
 ['dec21','21 dec 2021',10479876,10479900],
 ['okt21','21 okt 2021',10479890,10479870],
 ['dec20','Dec 2020 · teori',10479521,10479896],
 ['dec20p','Dec 2020 · problem',10479884,10479896],
 ['okt20','15 okt 2020',10479853,10479860]
];
const PREP=[
 ['01','Börja med ett försök','5–10 min utan anteckningar. Skriv målet och vilka villkor du faktiskt har.'],
 ['02','Reparera en lucka','Läs en rekap eller en lösning. Stäng den och gör om beräkningen.'],
 ['03','Återkalla nästa gång','Skriv en definition och lös en närliggande uppgift efter 2–3 dagar.']
];
