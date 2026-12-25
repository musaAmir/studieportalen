/* Uppgifterna under "Formelval & fällor" i SK1115. Slump, rättning och urval finns i ../../drill-core.js.
   Varje typ hör till ett metodblad (method). Först väljs samband, sedan räknas svaret.
   signal, relation och trap visas även i översikten "Signal, samband, fälla". */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../../drill-core.js'));
  else root.SK1115Drills = factory(root.DrillCore);
})(typeof globalThis !== 'undefined' ? globalThis : this, core => {
  'use strict';

  const { minus, significant } = core;
  const tex = String.raw;
  const K = 8.99e9;
  const EPS0 = 8.854e-12;
  const MU0 = 4e-7 * Math.PI;
  const CHARGE = 1.602e-19;
  const MASS = { elektron: 9.109e-31, proton: 1.673e-27 };
  const SOUND = 340;
  const constants = 'k = 8,99·10⁹ N m²/C², ε₀ = 8,854·10⁻¹² F/m, μ₀ = 4π·10⁻⁷ T m/A, e = 1,602·10⁻¹⁹ C, elektronens massa 9,109·10⁻³¹ kg, protonens massa 1,673·10⁻²⁷ kg, ljudets fart 340 m/s.';

  /* Siffror i löptext och i KaTeX. Klammern runt kommat hindrar KaTeX från att lägga in ett mellanrum. */
  const say = n => minus(String(Number(n.toPrecision(10)))).replace('.', ',');
  const t = (n, digits = 4) => significant(n, digits).replace(/−/g, '-').replace(',', '{,}').replace(/·10\^(-?\d+)/, String.raw`\cdot10^{$1}`);
  const rad = degrees => degrees * Math.PI / 180;
  const deg = radians => radians * 180 / Math.PI;

  /* Alternativen blandas. why visas bara när just det alternativet valts och är fel. */
  const choose = (r, label, answer, options, id = 'modell') =>
    ({ id, label, kind: 'choice', answer, options: r.shuffle(options.map(([value, text, why]) => ({ value, label: text, why }))) });
  const num = (id, label, answer, traps = [], tolerance) => ({ id, label, kind: 'num', answer, traps, ...(tolerance ? { tolerance } : {}) });

  const types = [
    {
      id: 'faltsumma', method: 'coulomb', title: 'Elfält från två laddningar',
      signal: 'Flera punktladdningar och en punkt vid sidan av linjen mellan dem.',
      relation: tex`$\vec E=\sum_i\frac{kq_i}{r_i^2}\hat r_i$, komponent för komponent`,
      trap: 'Att addera beloppen. Fälten pekar åt olika håll, så en komponent tar ut sig och den andra blir mindre än summan.',
      make(r) {
        const q = r.int(2, 9);
        const a = r.int(3, 9);
        const h = r.int(4, 12);
        const same = r.pick([true, false]);
        const sign = r.pick([1, -1]);
        const left = sign * q;
        const right = same ? left : -left;
        const dist = Math.hypot(a, h) / 100;
        const one = K * q * 1e-9 / dist ** 2;
        const part = (same ? h : a) / 100 / dist;
        const field = 2 * one * part;
        const direction = same ? (sign > 0 ? '+y' : '-y') : (sign > 0 ? '+x' : '-x');
        const wrongWay = 'Rita pilen från varje laddning för sig: bort från plus, mot minus. Se sedan vilken komponent som överlever.';
        return {
          given: { left, right, a, h },
          prompt: `<p>Två punktladdningar ligger på x-axeln: <strong>${left > 0 ? '+' : ''}${say(left)} nC</strong> i x = −${a} cm och <strong>${right > 0 ? '+' : ''}${say(right)} nC</strong> i x = +${a} cm. Bestäm det elektriska fältet i punkten x = 0, y = +${h} cm.</p>`,
          fields: [
            choose(r, 'Vilket samband leder till fältets belopp?', 'vektor', [
              ['vektor', tex`Lägg ihop $kq/r^2$ från varje laddning som vektorer`, ''],
              ['belopp', tex`$E=2kq/r^2$, summan av de två beloppen`, 'Beloppen får bara adderas när fälten pekar åt samma håll. Här bildar de en vinkel.'],
              ['gauss', 'Gauss lag med en sfär genom punkten', 'Gauss lag gäller, men fältet är inte lika stort överallt på sfären. Därför går E inte att lösa ut.'],
              ['potential', tex`Räkna ut $V=\sum kq/r$ och ta $E=V/r$`, tex`$E=V/r$ gäller bara för en ensam punktladdning. Annars krävs derivatan $\vec E=-\nabla V$.`]]),
            choose(r, 'Åt vilket håll pekar fältet?', direction, [['+x', 'Åt höger, +x', wrongWay], ['-x', 'Åt vänster, −x', wrongWay], ['+y', 'Uppåt, +y', wrongWay], ['-y', 'Nedåt, −y', wrongWay]], 'riktning'),
            num('E', 'Fältets belopp, i N/C', field, [
              [2 * one, 'Du adderade beloppen. Ta med riktningen för varje bidrag.'],
              [one, 'Det är fältet från den ena laddningen.'],
              [2 * one * (same ? a : h) / 100 / dist, 'Du tog den komponent som tar ut sig. Rita de två pilarna.'],
              [2 * K * q * 1e-9 / ((same ? h : a) / 100) ** 2, 'Avståndet ska vara från laddningen till punkten, alltså hypotenusan.']]),
          ],
          steps: [
            tex`Avståndet från varje laddning till punkten är hypotenusan: $r=\sqrt{${t(a / 100)}^2+${t(h / 100)}^2}=${t(dist)}$ m.`,
            tex`Ett bidrag har beloppet $kq/r^2=${t(one)}$ N/C.`,
            same ? tex`Laddningarna är lika. x-komponenterna tar ut varandra och y-komponenterna adderas. Andelen längs y är $h/r=${t(part)}$.`
              : tex`Laddningarna har olika tecken. y-komponenterna tar ut varandra och x-komponenterna adderas. Andelen längs x är $a/r=${t(part)}$.`,
            tex`$E=2\cdot${t(one)}\cdot${t(part)}=${t(field)}$ N/C åt ${minus(direction)}. Fältet pekar bort från plus och mot minus.`,
          ],
        };
      },
    },
    {
      id: 'laddadklot', method: 'gauss', title: 'Fältet i och utanför ett laddat klot',
      signal: 'Laddningen är jämnt fördelad med sfärisk, cylindrisk eller plan symmetri.',
      relation: tex`$E\cdot4\pi r^2=Q_{\rm in}/\epsilon_0$ för en sfär`,
      trap: 'Att använda hela laddningen inne i klotet. Bara laddningen innanför din Gaussyta räknas, och i en ledare är den noll.',
      make(r) {
        const total = r.int(2, 20);
        const radius = r.int(8, 30);
        const kind = r.pick(['inne', 'inne', 'ute', 'ledare']);
        const at = kind === 'ute' ? radius + r.int(3, 20) : r.int(Math.ceil(radius * 0.25), Math.floor(radius * 0.8));
        const ratio = at / radius;
        const enclosed = kind === 'inne' ? total * ratio ** 3 : kind === 'ute' ? total : 0;
        const field = q => K * q * 1e-9 / (at / 100) ** 2;
        const E = field(enclosed);
        const wrongQ = kind === 'inne'
          ? [[total, 'Du tog hela laddningen. Punkten ligger inne i klotet, så bara en del av den är innesluten.'], [total * ratio ** 2, 'Volymen växer med radien i kubik, inte i kvadrat.'], [total * ratio, 'Volymen växer med radien i kubik.']]
          : kind === 'ute' ? [[total * ratio ** 3, 'Utanför klotet är all laddning innesluten, men aldrig mer än så.']]
            : [[total, 'I en ledare i jämvikt sitter laddningen på ytan. Din Gaussyta ligger innanför.'], [total * ratio ** 3, 'Så räknar du för en isolator. I en ledare sitter laddningen på ytan.']];
        return {
          given: { total, radius, at, kind },
          prompt: `<p>Ett massivt klot av <strong>${kind === 'ledare' ? 'metall' : 'ett isolerande material'}</strong> har radien <strong>${radius} cm</strong> och den totala laddningen <strong>+${total} nC</strong>${kind === 'ledare' ? ' i elektrostatisk jämvikt' : ', jämnt fördelad i volymen'}. Bestäm fältet <strong>${at} cm</strong> från centrum. Räkna med ε₀ även inne i klotet.</p>`,
          fields: [
            choose(r, 'Hur stor laddning ligger innanför Gaussytan?', { inne: 'kub', ute: 'hela', ledare: 'noll' }[kind], [
              ['kub', tex`$Q(r/R)^3$`, kind === 'ute' ? 'Punkten ligger utanför klotet. Då är hela laddningen innesluten.' : 'Det gäller en jämnt laddad isolator. I en ledare sitter laddningen på ytan.'],
              ['hela', tex`Hela $Q$`, 'Gaussytan ligger inne i klotet, så den kan inte innesluta allt.'],
              ['noll', 'Ingen', kind === 'ute' ? 'Gaussytan går runt hela klotet.' : 'Det gäller en ledare. I en isolator finns laddning i hela volymen.'],
              ['kvadrat', tex`$Q(r/R)^2$`, 'Kvadraten hör till area. Laddningen följer volymen, om den alls finns i volymen.']]),
            num('Q', 'Innesluten laddning, i nC', enclosed, wrongQ),
            num('E', 'Fältets belopp, i N/C', E, wrongQ.map(([q]) => [field(q), 'Sambandet stämmer, men den inneslutna laddningen är fel.'])),
          ],
          steps: [
            tex`Lägg en sfär med radien $r=${t(at / 100)}$ m genom punkten. Symmetrin ger samma E överallt på den: $E\cdot4\pi r^2=Q_{\rm in}/\epsilon_0$.`,
            kind === 'inne' ? tex`Laddningen är jämnt fördelad, så andelen är kvoten mellan volymerna: $Q_{\rm in}=${total}\cdot(${at}/${radius})^3=${t(enclosed)}$ nC.`
              : kind === 'ute' ? `Sfären går runt hela klotet, så den innesluter all laddning: ${total} nC.`
                : 'I en ledare i jämvikt sitter all överskottsladdning på ytan. Innanför finns ingen, så den inneslutna laddningen är 0.',
            kind === 'ledare' ? 'Då är också E = 0. Hade det funnits ett fält i metallen skulle elektronerna röra sig, och då vore det inte jämvikt.'
              : tex`$E=kQ_{\rm in}/r^2=${t(E)}$ N/C, riktat utåt.`,
            kind === 'inne' ? 'Kontroll: inne i klotet växer E med r. Vid ytan ger båda uttrycken samma värde.' : kind === 'ute' ? 'Kontroll: utanför ser klotet ut som en punktladdning i centrum.' : tex`Kontroll: strax utanför ytan är fältet däremot $kQ/R^2$.`,
          ],
        };
      },
    },
    {
      id: 'acceleration', method: 'potential', title: 'Laddning som accelereras genom en spänning',
      signal: 'Start och slut anges med potential, och farten efteråt söks.',
      relation: tex`$\Delta K=-q\,\Delta V$ och $K=\tfrac12mv^2$`,
      trap: 'Att tappa minustecknet eller tro att elektroner söker låg potential. En negativ laddning får fart mot högre potential.',
      make(r) {
        const particle = r.pick(['elektron', 'proton']);
        const volts = r.int(5, 50) * 10;
        const base = r.int(1, 20) * 10;
        const [from, to] = particle === 'elektron' ? [base, base + volts] : [base + volts, base];
        const speed = mass => Math.sqrt(2 * CHARGE * volts / mass) / 1e6;
        const v = speed(MASS[particle]);
        const other = particle === 'elektron' ? 'proton' : 'elektron';
        return {
          given: { particle, from, to },
          prompt: `<p>En <strong>${particle}</strong> släpps från vila i en punkt med potentialen <strong>${from} V</strong> och passerar sedan en punkt med potentialen <strong>${to} V</strong>. Bara elektriska krafter verkar. Räkna utan relativitetsteori.</p>`,
          fields: [
            choose(r, 'Vilket samband passar?', 'energi', [
              ['energi', tex`$\Delta K=-q\,\Delta V$`, ''],
              ['tecken', tex`$\Delta K=q\,\Delta V$`, 'Tecknet är fel. Elektrisk energi som försvinner blir rörelseenergi, så det behövs ett minus.'],
              ['avstand', tex`$F=qE$ med $E=V/r$`, 'Avståndet är inte givet och behövs inte. V/r gäller dessutom bara nära en ensam punktladdning.'],
              ['magnet', tex`$qvB=mv^2/r$`, 'Det gäller en cirkelbana i ett magnetfält. Här finns inget B.']]),
            num('K', 'Rörelseenergins ändring, i eV med tecken', volts, [[-volts, 'Partikeln får fart, så ändringen är positiv. Kontrollera tecknet på q och ΔV.'], [volts * CHARGE, 'Det är i joule. I elektronvolt blir talet lika stort som spänningen.']]),
            num('v', 'Farten i den andra punkten, i 10⁶ m/s', v, [
              [speed(MASS[other]), `Du använde massan för en ${other}.`],
              [v / Math.SQRT2, 'Glöm inte tvåan: v² = 2K/m.'],
              [v * 1e6, 'Svaret ska anges i miljoner meter per sekund.'],
              [v * v, 'Du har räknat ut v². Ta roten ur.']]),
          ],
          steps: [
            `ΔV är slut minus start: ${to} − ${from} = ${minus(to - from)} V.`,
            particle === 'elektron' ? tex`Elektronen har laddningen $-e$: $\Delta K=-(-e)(${volts})=${volts}$ eV.` : tex`Protonen har laddningen $+e$: $\Delta K=-e(-${volts})=${volts}$ eV.`,
            tex`I joule: $${volts}\cdot1{,}602\cdot10^{-19}=${t(volts * CHARGE)}$ J.`,
            tex`$v=\sqrt{\frac{2K}{m}}=\sqrt{\frac{2\cdot${t(volts * CHARGE)}}{${t(MASS[particle])}}}=${t(v * 1e6)}$ m/s.`,
            `Kontroll: det är ${significant(v * 1e6 / 3e8 * 100, 2)} % av ljusets fart, så det går bra att räkna utan relativitetsteori.`,
          ],
        };
      },
    },
    {
      id: 'dielektrikum', method: 'capacitance', title: 'Skjut in ett dielektrikum',
      signal: 'En kondensator ändras efter att den laddats. Leta efter orden ansluten eller bortkopplad.',
      relation: tex`Bortkopplad: $Q$ konstant. Ansluten: $V$ konstant. Sedan $Q=CV$ och $U=\tfrac12CV^2$`,
      trap: 'Att hålla fel storhet konstant. Utan batteri kan laddningen inte ta vägen någonstans, med batteri bestämmer batteriet spänningen.',
      make(r) {
        const C = r.int(10, 90) * 10;
        const V = r.int(5, 60);
        const er = r.pick([2, 2.5, 3, 4, 5]);
        const connected = r.pick([true, false]);
        const C2 = C * er;
        const V2 = connected ? V : V / er;
        const Q2 = C2 * V2 / 1000;
        const U = C * V * V / 2000;
        const U2 = connected ? U * er : U / er;
        return {
          given: { C, V, er, connected },
          prompt: `<p>En plattkondensator på <strong>${C} pF</strong> med luft mellan plattorna laddas till <strong>${V} V</strong>. ${connected ? 'Batteriet är <strong>fortfarande anslutet</strong>' : 'Batteriet <strong>kopplas bort</strong>'} när ett dielektrikum med ε<sub>r</sub> = ${say(er)} skjuts in och fyller hela mellanrummet.</p>`,
          fields: [
            choose(r, 'Vad är oförändrat när skivan skjuts in?', connected ? 'V' : 'Q', [
              ['V', 'Spänningen', 'Inget batteri håller spänningen uppe. Laddningen är instängd på plattorna.'],
              ['Q', 'Laddningen', 'Batteriet sitter kvar och kan skicka mer laddning. Det håller spänningen fast.'],
              ['U', 'Den lagrade energin', 'Energin ändras. Antingen gör batteriet ett arbete eller så dras skivan in av fältet.'],
              ['C', 'Kapacitansen', 'Ett dielektrikum som fyller mellanrummet gör kapacitansen ε<sub>r</sub> gånger större.']]),
            num('V', 'Spänning efteråt, i V', V2, [[connected ? V / er : V, connected ? 'Så blir det bara om batteriet kopplats bort.' : 'Så blir det bara om batteriet sitter kvar.'], [V * er, 'Större kapacitans med samma laddning ger lägre spänning, aldrig högre.']]),
            num('Q', 'Laddning efteråt, i nC', Q2, [[connected ? C * V / 1000 : C2 * V / 1000, connected ? 'Det är laddningen före. Batteriet skickar mer.' : 'Laddningen kan inte öka när batteriet är bortkopplat.']]),
            num('U', 'Lagrad energi efteråt, i nJ', U2, [[connected ? U / er : U * er, 'Du använde fel storhet som konstant.'], [U, 'Det är energin före.'], [2 * U2, 'Glöm inte faktorn en halv: U = QV/2.']]),
          ],
          steps: [
            tex`Kapacitansen blir $C'=\epsilon_rC=${t(er)}\cdot${C}=${t(C2)}$ pF i båda fallen.`,
            connected ? `Batteriet sitter kvar, så spänningen är ${V} V hela tiden.` : tex`Laddningen är instängd: $Q=CV=${t(C * V / 1000)}$ nC både före och efter.`,
            connected ? tex`$Q'=C'V=${t(Q2)}$ nC. Batteriet har skickat ut mer laddning.` : tex`$V'=Q/C'=${V}/${t(er)}=${t(V2)}$ V.`,
            tex`$U'=\tfrac12Q'V'=${t(U2)}$ nJ. Före var den $${t(U)}$ nJ.`,
          ],
        };
      },
    },
    {
      id: 'inreresistans', method: 'dc', title: 'Källa med inre resistans och grenar',
      signal: 'Ett batteri med emk och inre resistans, och resistorer där strömmen delar sig.',
      relation: tex`$I=\mathcal E/(R_i+R_{\rm yttre})$, sedan $U=\mathcal E-R_iI$`,
      trap: 'Att räkna resistorer som seriekopplade fast strömmen delar sig mellan dem, eller att glömma den inre resistansen.',
      make(r) {
        const emf = r.pick([6, 9, 12, 18, 24]);
        const inner = r.pick([0.5, 1, 1.5, 2]);
        const R1 = r.int(2, 12);
        const [R2, R3] = r.shuffle([4, 6, 8, 10, 12, 15, 20, 24, 30]);
        const pair = R2 * R3 / (R2 + R3);
        const I = emf / (inner + R1 + pair);
        const I2 = I * R3 / (R2 + R3);
        return {
          given: { emf, inner, R1, R2, R3 },
          prompt: `<p>Ett batteri har emk <strong>${emf} V</strong> och inre resistans <strong>${say(inner)} Ω</strong>. Strömmen går först genom R₁ = <strong>${R1} Ω</strong> och delar sig sedan mellan R₂ = <strong>${R2} Ω</strong> och R₃ = <strong>${R3} Ω</strong>, som sitter mellan samma två noder.</p>`,
          fields: [
            choose(r, 'Vilken total resistans känner batteriets emk?', 'ratt', [
              ['ratt', tex`$R_i+R_1+\dfrac{R_2R_3}{R_2+R_3}$`, ''],
              ['serie', tex`$R_i+R_1+R_2+R_3$`, 'R₂ och R₃ har inte samma ström. Den delar sig, så de är parallellkopplade.'],
              ['inre', tex`$R_1+\dfrac{R_2R_3}{R_2+R_3}$`, 'Den inre resistansen sitter också i vägen för strömmen.'],
              ['parallell', tex`$\left(\frac1{R_1}+\frac1{R_2}+\frac1{R_3}\right)^{-1}$`, 'Hela strömmen går genom R₁, så den sitter i serie med resten.']]),
            num('I', 'Strömmen genom batteriet, i A', I, [
              [emf / (R1 + pair), 'Den inre resistansen saknas.'], [emf / (inner + R1 + R2 + R3), 'R₂ och R₃ är parallellkopplade, inte i serie.']]),
            num('I2', 'Strömmen genom R₂, i A', I2, [
              [I * R2 / (R2 + R3), 'Grenarna är förväxlade. Den mindre resistansen får den större strömmen.'], [I / 2, 'Strömmen delar sig lika bara om grenarna är lika.']]),
            num('U', 'Batteriets polspänning, i V', emf - inner * I, [
              [emf, 'Det är emk. När ström flyter faller en del av den över den inre resistansen.'], [inner * I, 'Det är spänningsfallet inne i batteriet.'], [emf + inner * I, 'Spänningsfallet ska dras bort.']]),
          ],
          steps: [
            tex`Parallellkopplingen: $R_{23}=\frac{${R2}\cdot${R3}}{${R2}+${R3}}=${t(pair)}$ Ω.`,
            tex`Allt i serie: $${t(inner)}+${R1}+${t(pair)}=${t(inner + R1 + pair)}$ Ω, så $I=${emf}/${t(inner + R1 + pair)}=${t(I)}$ A.`,
            tex`Spänningen över paret är $IR_{23}=${t(I * pair)}$ V. Då är $I_2=${t(I * pair)}/${R2}=${t(I2)}$ A.`,
            tex`Polspänning: $\mathcal E-R_iI=${emf}-${t(inner)}\cdot${t(I)}=${t(emf - inner * I)}$ V.`,
            tex`Kontroll: $I_3=${t(I - I2)}$ A och $I_2+I_3=I$.`,
          ],
        };
      },
    },
    {
      id: 'rcforlopp', method: 'rc', title: 'Hur lång tid tar upp- eller urladdningen?',
      signal: 'En kondensator, en resistor, en strömbrytare och en tid.',
      relation: tex`$V_C(t)=V_\infty+(V_0-V_\infty)e^{-t/\tau}$ med $\tau=RC$`,
      trap: 'Att ta formeln för urladdning när kondensatorn laddas upp. Skriv ned startvärde och slutvärde först, då räcker en enda formel.',
      make(r) {
        const kohm = r.pick([1, 2, 5, 10, 20, 47, 100]);
        const uF = r.pick([1, 2.2, 4.7, 10, 22, 47]);
        const high = r.pick([6, 9, 12, 15, 24]);
        const mode = r.pick(['ur', 'upp', 'delvis']);
        const V0 = mode === 'ur' ? high : mode === 'upp' ? 0 : r.int(1, Math.floor(high / 3));
        const Vend = mode === 'ur' ? 0 : high;
        const share = r.int(25, 85) / 100;
        const V = Math.round((V0 + (Vend - V0) * share) * 10) / 10;
        const tau = kohm * uF;
        const time = tau * Math.log((V0 - Vend) / (V - Vend));
        return {
          given: { kohm, uF, V0, Vend, V },
          prompt: `<p>En kondensator på <strong>${say(uF)} µF</strong> har spänningen <strong>${V0} V</strong>. Vid t = 0 ${mode === 'ur' ? 'kopplas den ur genom' : `ansluts den till en ideal källa på <strong>${high} V</strong> genom`} en resistor på <strong>${kohm} kΩ</strong>. När är spänningen över kondensatorn <strong>${say(V)} V</strong>?</p>`,
          fields: [
            choose(r, 'Vilka värden ska in i den allmänna formeln?', 'ratt', [
              ['ratt', tex`$V_0=${V0}$ V och $V_\infty=${Vend}$ V`, ''],
              ['omvand', tex`$V_0=${Vend}$ V och $V_\infty=${V0}$ V`, 'Start och slut har bytt plats. V₀ är spänningen precis när omkopplingen sker.'],
              ['mal', tex`$V_0=${V0}$ V och $V_\infty=${t(V)}$ V`, 'Slutvärdet är det kondensatorn når efter mycket lång tid, inte värdet du frågar efter.'],
              ['linje', 'Ingen, spänningen ändras lika mycket varje sekund', 'Strömmen minskar när spänningen över resistorn minskar. Förloppet är exponentiellt.']]),
            num('tau', 'Tidskonstanten, i ms', tau, [[tau / 1000, 'Det är i sekunder. kΩ gånger µF blir millisekunder.'], [kohm / uF, 'τ är R gånger C.']]),
            num('t', 'Tiden, i ms', time, [
              ...(mode === 'ur' ? [[tau * Math.log(1 / (1 - V / V0)), 'Det är formeln för uppladdning. Här går spänningen mot 0.']] : [[tau * Math.log(high / V), 'Det är formeln för urladdning. Här närmar sig spänningen källans värde.']]),
              ...(mode === 'delvis' ? [[-tau * Math.log(1 - V / high), 'Du räknade som om kondensatorn var tom från början.']] : []),
              [time / 1000, 'Det är i sekunder.'], [time / Math.LN10, 'Du använde tiologaritmen. e-funktionen kräver ln.']]),
          ],
          steps: [
            tex`$\tau=RC=${kohm}\cdot10^3\cdot${t(uF)}\cdot10^{-6}$ s $=${t(tau)}$ ms.`,
            `Start: ${V0} V, eftersom spänningen över en kondensator inte kan hoppa. Slut: ${Vend} V, eftersom strömmen då har upphört.`,
            tex`$${t(V)}=${Vend}+(${V0}-${Vend})e^{-t/\tau}$ ger $e^{-t/\tau}=\frac{${t(V)}-${Vend}}{${V0}-${Vend}}=${t((V - Vend) / (V0 - Vend))}$.`,
            tex`$t=-\tau\ln(${t((V - Vend) / (V0 - Vend))})=${t(time)}$ ms, alltså ${significant(time / tau, 3)} tidskonstanter.`,
            'Kontroll: efter en tidskonstant har 63 % av vägen till slutvärdet avverkats.',
          ],
        };
      },
    },
    {
      id: 'tradar', method: 'magnetic', title: 'Magnetfältet mellan två ledare',
      signal: 'Långa raka ledare med ström och en punkt på givet avstånd.',
      relation: tex`$B=\frac{\mu_0I}{2\pi r}$ för varje ledare, sedan vektorsumma`,
      trap: 'Att addera när strömmarna går åt samma håll. Mellan ledarna motverkar fälten då varandra. Kontrollera med högerhanden.',
      make(r) {
        const same = r.pick([true, false]);
        let I1, I2, d, x, B1, B2;
        /* Nästan lika fält ger en liten skillnad där avrundningen tar över. */
        do {
          [I1, I2, d] = [r.int(2, 20), r.int(2, 20), r.int(6, 20)];
          x = r.int(2, d - 2);
          B1 = 0.2 * I1 / (x / 100);
          B2 = 0.2 * I2 / ((d - x) / 100);
        } while (Math.abs(B1 - B2) < 0.2 * (B1 + B2));
        const B = same ? Math.abs(B1 - B2) : B1 + B2;
        return {
          given: { I1, I2, d, x, same },
          prompt: `<p>Två långa, raka och parallella ledare ligger <strong>${d} cm</strong> från varandra i luft. Den första har strömmen <strong>${I1} A</strong> och den andra <strong>${I2} A</strong>, åt <strong>${same ? 'samma' : 'motsatt'} håll</strong>. Punkten P ligger mellan dem, i samma plan och <strong>${x} cm</strong> från den första.</p>`,
          fields: [
            choose(r, 'Hur kombineras fälten i P?', same ? 'minus' : 'plus', [
              ['minus', tex`$\left|\frac{\mu_0I_1}{2\pi r_1}-\frac{\mu_0I_2}{2\pi r_2}\right|$`, 'Använd högerhanden på varje ledare. Med motsatta strömmar pekar båda fälten åt samma håll mellan dem.'],
              ['plus', tex`$\frac{\mu_0I_1}{2\pi r_1}+\frac{\mu_0I_2}{2\pi r_2}$`, 'Använd högerhanden på varje ledare. Med strömmar åt samma håll pekar fälten åt motsatta håll mellan dem.'],
              ['kvadrat', tex`$\frac{\mu_0I_1}{4\pi r_1^2}\pm\frac{\mu_0I_2}{4\pi r_2^2}$`, 'Kvadraten på avståndet hör till ett kort ledarstycke. För en lång ledare avtar fältet som 1/r.'],
              ['pythagoras', tex`$\sqrt{B_1^2+B_2^2}$`, 'Det gäller vinkelräta fält. Här ligger båda längs samma linje.']]),
            num('B', 'Fältets belopp i P, i µT', B, [
              [same ? B1 + B2 : Math.abs(B1 - B2), same ? 'Strömmar åt samma håll ger motriktade fält mellan ledarna. Ta skillnaden.' : 'Motsatta strömmar ger fält åt samma håll mellan ledarna. Lägg ihop.'],
              [B1, 'Det är bara fältet från den första ledaren.'], [B2, 'Det är bara fältet från den andra ledaren.'], [B * Math.PI, 'Kontrollera π: μ₀/(2π) är exakt 2·10⁻⁷ T m/A.']]),
          ],
          steps: [
            tex`$B_1=\frac{\mu_0I_1}{2\pi r_1}=2\cdot10^{-7}\cdot\frac{${I1}}{${t(x / 100)}}$ T $=${t(B1)}$ µT.`,
            tex`Avståndet till den andra ledaren är ${d} − ${x} = ${d - x} cm: $B_2=${t(B2)}$ µT.`,
            `Rikta höger tumme längs strömmen. Fingrarna visar fältets riktning runt ledaren. Mellan ledarna pekar fälten ${same ? 'åt motsatta håll, så de motverkar varandra' : 'åt samma håll, så de förstärker varandra'}.`,
            tex`$B=${same ? `|${t(B1)}-${t(B2)}|` : `${t(B1)}+${t(B2)}`}=${t(B)}$ µT.`,
          ],
        };
      },
    },
    {
      id: 'spiralbana', method: 'magnetic', title: 'Proton på sned i ett magnetfält',
      signal: 'En laddad partikel rör sig i ett givet magnetfält och en vinkel är angiven.',
      relation: tex`$r=\frac{mv_\perp}{|q|B}$ och $T=\frac{2\pi m}{|q|B}$ med $v_\perp=v\sin\theta$`,
      trap: 'Att använda hela farten i radien. Bara den del som är vinkelrät mot fältet böjs av. Magnetkraften ändrar aldrig farten.',
      make(r) {
        const speed = r.int(10, 90) / 10;
        const field = r.int(2, 30) / 100;
        const angle = r.pick([25, 30, 35, 40, 50, 55, 60, 65, 70]);
        const radius = v => MASS.proton * v * 1e5 / (CHARGE * field) * 100;
        const R = radius(speed * Math.sin(rad(angle)));
        const T = 2 * Math.PI * MASS.proton / (CHARGE * field) * 1e6;
        return {
          given: { speed, field, angle },
          prompt: `<p>En proton har farten <strong>${say(speed)}·10⁵ m/s</strong> i ett homogent magnetfält på <strong>${say(field)} T</strong>. Vinkeln mellan hastigheten och fältet är <strong>${angle}°</strong>.</p>`,
          fields: [
            choose(r, 'Vad händer med rörelsen?', 'spiral', [
              ['spiral', tex`$v\sin\theta$ ger en cirkel och $v\cos\theta$ är konstant längs fältet`, ''],
              ['omvant', tex`$v\cos\theta$ ger en cirkel och $v\sin\theta$ är konstant längs fältet`, 'Vinkeln mäts från fältet. Delen längs fältet är då v cos θ, och den känner ingen kraft.'],
              ['cirkel', tex`Hela $v$ ger en cirkel vinkelrätt mot fältet`, 'Det gäller bara när vinkeln är 90°.'],
              ['fart', 'Kraften ökar protonens fart', 'Kraften är alltid vinkelrät mot hastigheten och gör inget arbete.']]),
            num('r', 'Banans radie, i cm', R, [
              [radius(speed), 'Du använde hela farten. Ta bara delen vinkelrätt mot fältet.'],
              [radius(speed * Math.cos(rad(angle))), 'Du tog delen längs fältet. Vinkelrätt mot fältet är v sin θ.'], [R / 100, 'Det är i meter.']]),
            num('T', 'Tiden för ett varv, i µs', T, [[T * Math.sin(rad(angle)), 'Farten tar ut sig: långsammare partiklar går i mindre cirklar. Tiden beror inte på vinkeln.'], [T / (2 * Math.PI), 'Glöm inte 2π för ett helt varv.']]),
          ],
          steps: [
            tex`Dela upp hastigheten: $v_\perp=${t(speed)}\cdot10^5\cdot\sin ${angle}°=${t(speed * 1e5 * Math.sin(rad(angle)))}$ m/s.`,
            tex`Magnetkraften ger centripetalkraften: $qv_\perp B=mv_\perp^2/r$, så $r=\frac{mv_\perp}{qB}=${t(R)}$ cm.`,
            tex`Ett varv: $T=\frac{2\pi r}{v_\perp}=\frac{2\pi m}{qB}=${t(T)}$ µs. Farten försvinner ur uttrycket.`,
            'Längs fältet fortsätter protonen med konstant hastighet. Tillsammans blir det en spiral.',
          ],
        };
      },
    },
    {
      id: 'spole', method: 'induction', title: 'Inducerad spänning med vinkel mot planet',
      signal: 'Något ändras: fältet, arean eller vinkeln. Läs noga vad vinkeln mäts mot.',
      relation: tex`$|\mathcal E|=N\left|\frac{d\Phi}{dt}\right|$ med $\Phi=BA\cos\theta$, där $\theta$ mäts mot normalen`,
      trap: 'Att sätta in vinkeln mot spolens plan i cosinus. Formeln vill ha vinkeln mot normalen, alltså 90° minus den.',
      make(r) {
        const N = r.int(4, 40) * 5;
        const area = r.int(5, 50);
        const angle = r.pick([20, 25, 30, 35, 50, 55, 60, 65, 70]);
        const B1 = r.int(0, 20) / 100;
        const B2 = B1 + r.int(10, 50) / 100;
        const ms = r.pick([10, 20, 25, 40, 50, 80, 100]);
        const ohm = r.int(2, 30);
        const flat = N * area * 1e-4 * (B2 - B1) / (ms / 1000) * 1000;
        const emf = flat * Math.sin(rad(angle));
        return {
          given: { N, area, angle, B1, B2, ms, ohm },
          prompt: `<p>En platt spole har <strong>${N} varv</strong> och arean <strong>${area} cm²</strong>. Ett homogent magnetfält bildar vinkeln <strong>${angle}° med spolens plan</strong>. Fältet ökar jämnt från <strong>${say(B1)} T</strong> till <strong>${say(B2)} T</strong> på <strong>${ms} ms</strong>. Kretsens resistans är <strong>${ohm} Ω</strong>.</p>`,
          fields: [
            choose(r, 'Vilket uttryck ger flödet genom ett varv?', 'sin', [
              ['sin', tex`$BA\cos(90°-${angle}°)$`, ''],
              ['cos', tex`$BA\cos ${angle}°$`, 'Vinkeln är given mot spolens plan. I BA cos θ mäts θ från normalen, som står vinkelrätt mot planet.'],
              ['platt', tex`$BA$`, 'Det gäller bara när fältet går rakt igenom spolen.'],
              ['noll', '0, eftersom fältet är homogent', 'Ett homogent fält ger också flöde. Det är tidsändringen som ger spänningen.']]),
            num('emf', 'Inducerad spänning, belopp i mV', emf, [
              [flat * Math.cos(rad(angle)), 'Vinkeln är given mot planet, inte mot normalen.'], [flat, 'Vinkeln saknas.'], [emf / N, `Det är spänningen i ett varv. Spolen har ${N}.`],
              ...(B1 ? [[emf * B2 / (B2 - B1), 'Det är ändringen i fältet som räknas, inte slutvärdet.']] : []), [emf / 1000, 'Det är i volt.']]),
            num('I', 'Inducerad ström, belopp i mA', emf / ohm, [[emf * ohm, 'Dela med resistansen: I = ℰ/R.']]),
          ],
          steps: [
            `Normalen står vinkelrätt mot planet. Vinkeln mellan fältet och normalen är 90° − ${angle}° = ${90 - angle}°.`,
            tex`Flödet genom ett varv ändras med $\Delta\Phi=(${t(B2)}-${t(B1)})\cdot${t(area * 1e-4)}\cdot\cos ${90 - angle}°=${t(emf / 1000 / N * ms / 1000)}$ Wb.`,
            tex`$|\mathcal E|=N\frac{\Delta\Phi}{\Delta t}=${N}\cdot\frac{${t(emf / 1000 / N * ms / 1000)}}{${t(ms / 1000)}}$ V $=${t(emf)}$ mV.`,
            tex`$I=|\mathcal E|/R=${t(emf / ohm)}$ mA.`,
            'Riktningen följer av Lenz lag: fältet ökar, så strömmen skapar ett eget fält åt andra hållet genom spolen.',
          ],
        };
      },
    },
    {
      id: 'impedans', method: 'oscillations', title: 'Serie-RLC med växelspänning',
      signal: 'En sinusformad källa driver kretsen hela tiden. Frekvens och toppvärde eller effektivvärde är givna.',
      relation: tex`$Z=\sqrt{R^2+\left(\omega L-\frac1{\omega C}\right)^2}$ och $I=U/Z$ med $\omega=2\pi f$`,
      trap: 'Att sätta in f där det står ω, att addera reaktanserna eller att blanda toppvärde och effektivvärde.',
      make(r) {
        const R = r.int(2, 30) * 10;
        const mH = r.int(2, 40) * 10;
        const uF = r.pick([1, 2, 5, 10, 20, 50]);
        const f = r.pick([50, 60, 100, 200, 400]);
        const peak = r.pick([10, 20, 50, 100]);
        const w = 2 * Math.PI * f;
        const XL = w * mH / 1000;
        const XC = 1 / (w * uF * 1e-6);
        const Z = Math.hypot(R, XL - XC);
        const I = peak / Math.SQRT2 / Z * 1000;
        const slow = Math.hypot(R, f * mH / 1000 - 1 / (f * uF * 1e-6));
        return {
          given: { R, mH, uF, f, peak },
          prompt: `<p>En resistor på <strong>${R} Ω</strong>, en spole på <strong>${mH} mH</strong> och en kondensator på <strong>${uF} µF</strong> sitter i serie med en sinusformad källa. Källan har frekvensen <strong>${f} Hz</strong> och <strong>toppvärdet ${peak} V</strong>. Kretsen har varit på länge.</p>`,
          fields: [
            choose(r, 'Vilket samband ger kretsens impedans?', 'ratt', [
              ['ratt', tex`$\sqrt{R^2+(\omega L-\frac1{\omega C})^2}$`, ''],
              ['summa', tex`$R+\omega L+\frac1{\omega C}$`, 'Spänningarna når inte sina toppar samtidigt, så delarna kan inte adderas rakt av.'],
              ['plus', tex`$\sqrt{R^2+(\omega L+\frac1{\omega C})^2}$`, 'Spolens och kondensatorns spänningar är i motfas. De motverkar varandra.'],
              ['egen', tex`$1/\sqrt{LC}$`, 'Det är en vinkelfrekvens, den som kretsen svänger med av sig själv. Impedans har enheten ohm.']]),
            num('Z', 'Impedansen, i Ω', Z, [
              [slow, 'Du satte in f. Reaktanserna vill ha ω = 2πf.'], [R + XL + XC, 'Delarna är inte i fas och kan inte adderas rakt av.'],
              [Math.hypot(R, XL + XC), 'Reaktanserna har motsatt tecken: ta skillnaden.'], [R + Math.abs(XL - XC), 'Använd Pythagoras. Resistans och reaktans är 90° ur fas.']]),
            num('I', 'Strömmens effektivvärde, i mA', I, [[I * Math.SQRT2, 'Det är toppvärdet. Dela med roten ur 2.'], [I * 2, 'Toppvärdet ska delas med roten ur 2, inte multipliceras.'], [peak / Math.SQRT2 / slow * 1000, 'Strömmen bygger på en impedans räknad med f i stället för ω.']]),
          ],
          steps: [
            tex`$\omega=2\pi\cdot${f}=${t(w)}$ rad/s.`,
            tex`Spolen: $\omega L=${t(XL)}$ Ω. Kondensatorn: $1/(\omega C)=${t(XC)}$ Ω.`,
            tex`$Z=\sqrt{${R}^2+(${t(XL)}-${t(XC)})^2}=${t(Z)}$ Ω. Kretsen är ${XL > XC ? 'induktiv, så strömmen kommer efter spänningen' : 'kapacitiv, så strömmen kommer före spänningen'}.`,
            tex`Effektivvärde: $U=${peak}/\sqrt2=${t(peak / Math.SQRT2)}$ V, så $I=U/Z=${t(I)}$ mA.`,
            'Kontroll: Z kan aldrig bli mindre än R.',
          ],
        };
      },
    },
    {
      id: 'rlforlopp', method: 'oscillations', title: 'Ström som växer eller dör ut i en spole',
      signal: 'Spole och resistor, en strömbrytare och en tid. Ingen växelspänning.',
      relation: tex`$I(t)=I_\infty+(I_0-I_\infty)e^{-t/\tau}$ med $\tau=L/R$`,
      trap: 'Att skriva τ = RL som en parallell till τ = RC. För spolen är det L/R: mer resistans gör förloppet snabbare.',
      make(r) {
        const mH = r.int(2, 50) * 10;
        const ohm = r.int(2, 40) * 5;
        const volt = r.pick([5, 6, 9, 12, 24]);
        const on = r.pick([true, false]);
        const tau = mH / ohm;
        const time = Math.max(0.01, Math.round(tau * r.int(4, 22) * 10) / 100);
        const full = volt / ohm * 1000;
        const left = Math.exp(-time / tau);
        const I = on ? full * (1 - left) : full * left;
        return {
          given: { mH, ohm, volt, on, time },
          prompt: `<p>En spole på <strong>${mH} mH</strong> sitter i serie med en resistor på <strong>${ohm} Ω</strong>. ${on ? `Vid t = 0 ansluts en ideal källa på <strong>${volt} V</strong>.` : `Kretsen har länge varit ansluten till en ideal källa på <strong>${volt} V</strong>. Vid t = 0 ersätts källan med en ledning, så att kretsen fortfarande är sluten.`} Hur stor är strömmen efter <strong>${say(time)} ms</strong>?</p>`,
          fields: [
            choose(r, 'Vilket uttryck beskriver strömmen?', on ? 'upp' : 'ned', [
              ['upp', tex`$\frac{V}{R}\left(1-e^{-tR/L}\right)$`, 'Så ser det ut när strömmen växer från noll. Här flyter full ström från början.'],
              ['ned', tex`$\frac{V}{R}e^{-tR/L}$`, 'Så ser det ut när strömmen dör ut. Här är den noll från början.'],
              ['rl', tex`$\frac{V}{R}e^{-t/(RL)}$`, 'RL har fel enhet. L/R blir sekunder.'],
              ['lc', tex`$V\sqrt{C/L}\,\sin\omega t$`, 'Kretsen har ingen kondensator, så den kan inte svänga.']]),
            num('tau', 'Tidskonstanten, i ms', tau, [[mH * ohm / 1000, 'Tidskonstanten är L/R, inte RL.'], [ohm / mH, 'Du har vänt på kvoten.'], [tau / 1000, 'Det är i sekunder.']]),
            num('I', 'Strömmen, i mA', I, [[full - I, on ? 'Det är det som återstår. Strömmen börjar på noll och växer.' : 'Det är det som redan försvunnit. Strömmen börjar på V/R och minskar.'], [full, 'Det är strömmen när spolen inte längre gör motstånd.']]),
          ],
          steps: [
            tex`$\tau=L/R=\frac{${mH}\cdot10^{-3}}{${ohm}}$ s $=${t(tau)}$ ms.`,
            tex`Efter lång tid är spolen bara en ledning, så full ström är $V/R=${t(full)}$ mA.`,
            on ? 'Strömmen genom en spole kan inte hoppa. Den börjar på 0 och går mot full ström.' : 'Strömmen genom en spole kan inte hoppa. Den börjar på full ström och går mot 0.',
            tex`$e^{-t/\tau}=e^{-${t(time)}/${t(tau)}}=${t(left)}$, så $I=${t(I)}$ mA.`,
          ],
        };
      },
    },
    {
      id: 'lcsvangning', method: 'oscillations', title: 'Fri svängning i en LC-krets',
      signal: 'En laddad kondensator kopplas till en spole utan resistans och utan källa.',
      relation: tex`$\omega_0=1/\sqrt{LC}$, $f=\omega_0/2\pi$ och $\tfrac12CV^2=\tfrac12LI_{\max}^2$`,
      trap: 'Att svara med ω när frekvensen efterfrågas. De skiljer sig med en faktor 2π.',
      make(r) {
        const mH = r.pick([2, 5, 8, 10, 15, 20, 40, 50, 80]);
        const uF = r.pick([0.5, 1, 2, 4, 5, 8, 10, 20]);
        const V = r.int(3, 30);
        const w = 1 / Math.sqrt(mH * 1e-3 * uF * 1e-6);
        const f = w / 2 / Math.PI;
        const I = V * Math.sqrt(uF * 1e-6 / (mH * 1e-3)) * 1000;
        return {
          given: { mH, uF, V },
          prompt: `<p>En kondensator på <strong>${say(uF)} µF</strong> laddas till <strong>${V} V</strong>, kopplas bort från källan och ansluts sedan till en ideal spole på <strong>${mH} mH</strong>. Bortse från all resistans.</p>`,
          fields: [
            choose(r, 'Hur hittar du den största strömmen?', 'energi', [
              ['energi', tex`$\tfrac12CV^2=\tfrac12LI_{\max}^2$`, ''],
              ['ohm', tex`$I_{\max}=V/R$`, 'Det finns ingen resistans i kretsen.'],
              ['rc', tex`$I_{\max}=CV/\tau$ med $\tau=RC$`, 'Utan resistans finns ingen tidskonstant. Energin studsar fram och tillbaka.'],
              ['delad', tex`$\tfrac12CV^2=2\cdot\tfrac12LI_{\max}^2$`, 'När strömmen är som störst är kondensatorn tom. Då ligger all energi i spolen.']]),
            num('f', 'Svängningens frekvens, i Hz', f, [[w, 'Det är ω i rad/s. Dela med 2π för att få frekvensen.'], [w * 2 * Math.PI, 'Dela med 2π, multiplicera inte.']]),
            num('I', 'Största strömmen, i mA', I, [[I / Math.SQRT2, 'När strömmen är störst finns all energi i spolen, inte hälften.'], [I / 1000, 'Det är i ampere.']]),
          ],
          steps: [
            tex`$\omega_0=\frac1{\sqrt{LC}}=\frac1{\sqrt{${t(mH / 1000)}\cdot${t(uF * 1e-6)}}}=${t(w)}$ rad/s.`,
            tex`$f=\omega_0/2\pi=${t(f)}$ Hz.`,
            tex`Energin från början: $\tfrac12CV^2=${t(uF * 1e-6 * V * V / 2)}$ J. När kondensatorn är tom ligger allt i spolen.`,
            tex`$I_{\max}=V\sqrt{C/L}=${t(I)}$ mA.`,
          ],
        };
      },
    },
    {
      id: 'vagfunktion', method: 'waves', title: 'Läs av en vågfunktion',
      signal: 'En given funktion y(x, t) med siffror framför x och t.',
      relation: tex`$\lambda=2\pi/k$, $v=\omega/k$ och $u_{\max}=\omega A$`,
      trap: 'Att blanda vågens fart med hur fort en punkt på strängen rör sig. Vågen går i sidled med ω/k, punkten rör sig upp och ned med högst ωA.',
      make(r) {
        const A = r.int(2, 25);
        const k = r.int(4, 60) / 2;
        const w = r.int(4, 80) * 5;
        const right = r.pick([true, false]);
        const shape = r.pick([['\\sin', 'sin'], ['\\cos', 'cos']]);
        const lambda = 2 * Math.PI / k;
        const why = 'Följ en punkt med konstant fas. Olika tecken på kx och ωt betyder att x måste öka när t ökar.';
        return {
          given: { A, k, w, right, shape: shape[1] },
          prompt: tex`<p>En våg på en sträng beskrivs av</p><p>$y(x,t)=${A}\,\text{mm}\cdot${shape[0]}(${t(k)}\,x${right ? '-' : '+'}${w}\,t)$</p><p>där x är i meter och t i sekunder.</p>`,
          fields: [
            choose(r, 'Åt vilket håll går vågen?', right ? 'hoger' : 'vanster', [['hoger', 'Mot större x', 'Samma tecken på kx och ωt: x måste minska när t ökar för att fasen ska vara konstant.'], ['vanster', 'Mot mindre x', why], ['star', 'Den står still', 'En stående våg är en produkt av en funktion av x och en av t. Här ligger x och t i samma argument.']], 'riktning'),
            num('lambda', 'Våglängden, i m', lambda, [[1 / k, 'k är 2π/λ, så λ = 2π/k.'], [k, 'Det är vågtalet k.'], [k / 2 / Math.PI, 'Du har vänt på kvoten.']]),
            num('v', 'Vågens fart, i m/s', w / k, [[k / w, 'Du har vänt på kvoten. rad/s delat med rad/m blir m/s.'], [w * A / 1000, 'Det är den högsta farten hos en punkt på strängen.'], [w / 2 / Math.PI, 'Det är frekvensen.']]),
            num('u', 'Högsta farten hos en punkt på strängen, i m/s', w * A / 1000, [[w / k, 'Det är vågens fart. En punkt på strängen rör sig upp och ned.'], [w * A, 'Amplituden är i mm. Gör om till meter.']]),
          ],
          steps: [
            tex`Talet framför x är $k=${t(k)}$ rad/m och talet framför t är $\omega=${w}$ rad/s.`,
            `Tecknen på kx och ωt är ${right ? 'olika, så vågen går mot större x' : 'lika, så vågen går mot mindre x'}. Då behåller argumentet samma värde när tiden går.`,
            tex`$\lambda=2\pi/k=${t(lambda)}$ m och $v=\omega/k=${t(w / k)}$ m/s.`,
            tex`En punkt på strängen har farten $\partial y/\partial t$, som är högst $\omega A=${w}\cdot${t(A / 1000)}=${t(w * A / 1000)}$ m/s.`,
          ],
        };
      },
    },
    {
      id: 'rorresonans', method: 'waves', title: 'Toner i rör och på strängar',
      signal: 'Något med två ändar resonerar. Leta efter orden öppen, stängd eller fast, och skilj överton från delton.',
      relation: tex`Lika ändar: $f_n=\frac{nv}{2L}$. Olika ändar: $f_n=\frac{(2n-1)v}{4L}$, $n=1,2,3\ldots$`,
      trap: 'Att ge ett rör med en stängd ände jämna deltoner. Första övertonen är då tre gånger grundtonen, inte två.',
      make(r) {
        const kind = r.pick(['halv', 'halv', 'oppen', 'strang']);
        const cm = r.int(20, 150);
        const v = kind === 'strang' ? r.int(8, 40) * 10 : SOUND;
        const overtone = r.int(1, 3);
        const L = cm / 100;
        const equal = v * (overtone + 1) / (2 * L);
        const mixed = v * (2 * overtone + 1) / (4 * L);
        const f = kind === 'halv' ? mixed : equal;
        const ground = kind === 'halv' ? v / (4 * L) : v / (2 * L);
        const name = ['första', 'andra', 'tredje'][overtone - 1];
        const about = { halv: `Ett rör som är <strong>stängt i ena änden och öppet i den andra</strong> är <strong>${cm} cm</strong> långt. Ljudets fart är ${SOUND} m/s.`, oppen: `Ett rör som är <strong>öppet i båda ändar</strong> är <strong>${cm} cm</strong> långt. Ljudets fart är ${SOUND} m/s.`, strang: `En sträng som är <strong>fast i båda ändar</strong> är <strong>${cm} cm</strong> lång. Vågor går längs den med farten <strong>${v} m/s</strong>.` }[kind];
        return {
          given: { kind, L, v, overtone },
          prompt: `<p>${about} Bortse från korrektioner vid rörets ändar.</p>`,
          fields: [
            choose(r, 'Hur mycket av en våglängd ryms i grundtonen?', kind === 'halv' ? 'kvart' : 'halv', [
              ['kvart', 'En fjärdedels våglängd', 'En fjärdedel går från nod till buk. Här är ändarna av samma slag, så det krävs nod till nod eller buk till buk.'],
              ['halv', 'En halv våglängd', 'En halv går från nod till nod. Här är ändarna olika: den ena har en nod och den andra en buk.'],
              ['hel', 'En hel våglängd', 'Det finns en längre våg som passar. Grundtonen är den längsta.']]),
            num('f1', 'Grundtonens frekvens, i Hz', ground, [[kind === 'halv' ? v / (2 * L) : v / (4 * L), 'Du använde fel sorts ändar.'], [v / L, 'Grundtonen har den längsta våg som passar. En hel våglängd är för kort.']]),
            num('f', `Den ${name} övertonens frekvens, i Hz`, f, [
              [kind === 'halv' ? equal : mixed, 'Du använde deltonerna för fel sorts ändar.'],
              [kind === 'halv' ? ground * (2 * overtone - 1) : ground * overtone, 'Grundtonen är inte en överton. Den första övertonen är nästa ton uppåt.'],
              ...(kind === 'halv' ? [[ground * (overtone + 1), 'Med olika ändar finns bara udda multiplar: 1, 3, 5, 7.']] : [])]),
          ],
          steps: [
            kind === 'halv' ? 'I den stängda änden kan luften inte röra sig, så där är en förskjutningsnod. I den öppna är det en buk. Från nod till buk är det en kvarts våglängd.' : kind === 'oppen' ? 'Båda ändarna är öppna och har bukar. Från buk till buk är det en halv våglängd.' : 'Båda ändarna är fasta och har noder. Från nod till nod är det en halv våglängd.',
            tex`Grundton: $\lambda_1=${kind === 'halv' ? 4 : 2}L=${t((kind === 'halv' ? 4 : 2) * L)}$ m, så $f_1=v/\lambda_1=${t(ground)}$ Hz.`,
            kind === 'halv' ? `Bara udda multiplar passar: f₁, 3f₁, 5f₁, 7f₁. Den ${name} övertonen är ${2 * overtone + 1}f₁.` : `Alla multiplar passar: f₁, 2f₁, 3f₁, 4f₁. Den ${name} övertonen är ${overtone + 1}f₁.`,
            tex`$f=${kind === 'halv' ? 2 * overtone + 1 : overtone + 1}\cdot${t(ground)}=${t(f)}$ Hz.`,
          ],
        };
      },
    },
    {
      id: 'ljudniva', method: 'sound', title: 'Ljudnivå på avstånd och från flera källor',
      signal: 'Decibel tillsammans med avstånd eller ett antal likadana källor.',
      relation: tex`$\Delta\beta=20\log\frac{r_1}{r_2}$ för avstånd och $+10\log N$ för $N$ oberoende källor`,
      trap: 'Att addera decibel. Två lika starka källor ger 3 dB mer, inte dubbelt så många decibel.',
      make(r) {
        const level = r.int(60, 95);
        const r1 = r.pick([1, 2, 3, 4, 5]);
        const r2 = r1 * r.pick([2, 3, 4, 5, 8, 10]);
        const N = r.pick([2, 3, 4, 5, 8, 10]);
        const far = level - 20 * Math.log10(r2 / r1);
        const all = far + 10 * Math.log10(N);
        const tight = 0.004;
        return {
          given: { level, r1, r2, N },
          prompt: `<p>En liten maskin ger ljudnivån <strong>${level} dB</strong> på <strong>${r1} m</strong> avstånd. Ljudet sprids lika åt alla håll utan reflexer eller dämpning. Du står <strong>${r2} m</strong> bort. Först är en maskin igång, sedan <strong>${N} likadana</strong>, alla på samma avstånd och oberoende av varandra.</p>`,
          fields: [
            choose(r, 'Vad får adderas när flera oberoende källor låter?', 'I', [
              ['I', tex`Intensiteterna, i W/m²`, ''],
              ['dB', 'Ljudnivåerna, i dB', 'Decibel är logaritmer. Att addera dem är som att multiplicera intensiteterna.'],
              ['p', 'Tryckamplituderna, i Pa', 'Det gäller källor i fas. Oberoende källor har ingen fast fasskillnad.'],
              ['max', 'Inget, den starkaste bestämmer', 'De andra bidrar också med energi. För lika källor är skillnaden tydlig.']]),
            num('far', 'Nivån från en maskin där du står, i dB', far, [[level - 10 * Math.log10(r2 / r1), 'Intensiteten avtar med avståndet i kvadrat, så det blir 20 log.'], [level * r1 / r2, 'Decibel är en logaritm och kan inte delas med avståndet.'], [level * (r1 / r2) ** 2, 'Det är intensiteten som följer 1/r², inte decibeltalet.']], tight),
            num('all', `Nivån från ${N} maskiner där du står, i dB`, all, [[far * N, 'Decibel får inte multipliceras med antalet. Lägg till 10 log N.'], [far + 20 * Math.log10(N), 'Oberoende källor ger N gånger intensiteten, alltså 10 log N. 20 log N kräver att de är i fas.'], [level + 10 * Math.log10(N), 'Du glömde avståndet.']], tight),
          ],
          steps: [
            tex`Intensiteten avtar som $1/r^2$: $I_2/I_1=(${r1}/${r2})^2$.`,
            tex`$\beta_2=${level}+10\log(${r1}/${r2})^2=${level}-20\log ${t(r2 / r1)}=${t(far)}$ dB.`,
            tex`${N} oberoende källor ger ${N} gånger intensiteten: $+10\log ${N}=${t(10 * Math.log10(N))}$ dB.`,
            tex`Totalt $${t(far)}+${t(10 * Math.log10(N))}=${t(all)}$ dB.`,
            'Kontroll: dubbla avståndet ger 6 dB mindre, dubbla antalet källor ger 3 dB mer.',
          ],
        };
      },
    },
    {
      id: 'doppler', method: 'sound', title: 'Doppler: vem rör sig?',
      signal: 'En ljudkälla och en lyssnare där minst en rör sig.',
      relation: tex`$f'=f\,\frac{v\pm v_{\text{lyssnare}}}{v\mp v_{\text{källa}}}$, övre tecknet när de närmar sig`,
      trap: 'Att behandla källans och lyssnarens rörelse lika. Källan hör hemma i nämnaren och lyssnaren i täljaren.',
      make(r) {
        const f = r.int(8, 60) * 50;
        const u = r.int(26, 55);
        const source = r.pick([true, false]);
        const closer = r.pick([true, false]);
        const all = { 'k+': f * SOUND / (SOUND - u), 'k-': f * SOUND / (SOUND + u), 'l+': f * (SOUND + u) / SOUND, 'l-': f * (SOUND - u) / SOUND };
        const right = (source ? 'k' : 'l') + (closer ? '+' : '-');
        const flipped = (source ? 'k' : 'l') + (closer ? '-' : '+');
        const swapped = (source ? 'l' : 'k') + (closer ? '+' : '-');
        const who = 'Se efter vem som rör sig genom luften. Källans fart ändrar våglängden och står i nämnaren, lyssnarens står i täljaren.';
        const sign = 'Kontrollera tecknet: när de närmar sig ska frekvensen bli högre.';
        const why = key => key === flipped ? sign : key === swapped ? who : `${who} ${sign}`;
        return {
          given: { f, u, source, closer },
          prompt: `<p>${source ? `En siren med frekvensen <strong>${f} Hz</strong> rör sig med <strong>${u} m/s</strong> ${closer ? 'rakt mot' : 'rakt bort från'} en lyssnare som står still.` : `En siren som står still har frekvensen <strong>${f} Hz</strong>. En lyssnare rör sig med <strong>${u} m/s</strong> ${closer ? 'rakt mot' : 'rakt bort från'} den.`} Luften är stilla och ljudets fart är ${SOUND} m/s. Svara med fyra gällande siffror.</p>`,
          fields: [
            choose(r, 'Vilket uttryck ger den frekvens som hörs?', right, [
              ['k+', tex`$f\,\frac{v}{v-u}$`, why('k+')], ['k-', tex`$f\,\frac{v}{v+u}$`, why('k-')], ['l+', tex`$f\,\frac{v+u}{v}$`, why('l+')], ['l-', tex`$f\,\frac{v-u}{v}$`, why('l-')]]),
            num('f', 'Frekvensen som hörs, i Hz', all[right], [[all[flipped], sign], [all[swapped], who], [all[(source ? 'l' : 'k') + (closer ? '-' : '+')], `${who} ${sign}`]], 0.002),
          ],
          steps: [
            source ? `Källan rör sig. ${closer ? 'Den hinner efter sina egna vågor, så de trycks ihop framför den.' : 'Den åker ifrån sina egna vågor, så de dras ut bakom den.'} Våglängden ändras.` : `Lyssnaren rör sig. Vågorna i luften är oförändrade, men lyssnaren möter dem ${closer ? 'tätare' : 'glesare'}.`,
            source ? tex`Avståndet mellan vågtopparna blir $\lambda'=\frac{v${closer ? '-' : '+'}u}{f}=\frac{${SOUND}${closer ? '-' : '+'}${u}}{${f}}=${t((closer ? SOUND - u : SOUND + u) / f)}$ m.` : tex`Vågtopparna möts med farten $v${closer ? '+' : '-'}u=${closer ? SOUND + u : SOUND - u}$ m/s och ligger $v/f=${t(SOUND / f)}$ m isär.`,
            source ? tex`Lyssnaren hör $f'=v/\lambda'=${t(all[right], 5)}$ Hz.` : tex`Lyssnaren hör $f'=\frac{${closer ? SOUND + u : SOUND - u}}{${t(SOUND / f)}}=${t(all[right], 5)}$ Hz.`,
            `Kontroll: de ${closer ? 'närmar sig varandra och tonen är högre' : 'avlägsnar sig från varandra och tonen är lägre'} än ${f} Hz.`,
          ],
        };
      },
    },
    {
      id: 'polarisatorer', method: 'polarization', title: 'Ljus genom tre polarisatorer',
      signal: 'Opolariserat ljus och flera filter med vinklar.',
      relation: tex`Första filtret: $I_0/2$. Därefter $I\cos^2\Delta\theta$ för varje filter`,
      trap: 'Att räkna alla vinklar från det första filtret. I Malus lag är vinkeln den mellan ljusets polarisation och nästa filter, alltså mellan två filter i följd.',
      make(r) {
        const I0 = r.int(4, 40) * 10;
        const a2 = r.pick([20, 25, 30, 35, 40, 45, 50, 60]);
        const a3 = a2 + r.pick([15, 20, 30, 35, 40, 45, 50, 60]);
        const c2 = angle => Math.cos(rad(angle)) ** 2;
        const I2 = I0 / 2 * c2(a2);
        const I3 = I2 * c2(a3 - a2);
        return {
          given: { I0, a2, a3 },
          prompt: `<p>Opolariserat ljus med intensiteten <strong>${I0} W/m²</strong> går genom tre ideala polarisatorer. Den första har axeln lodrätt. Den andra är vriden <strong>${a2}°</strong> och den tredje <strong>${a3}°</strong> från lodlinjen, åt samma håll.</p>`,
          fields: [
            choose(r, 'Vilken vinkel ska in i Malus lag för det tredje filtret?', 'skillnad', [
              ['skillnad', `${a3}° − ${a2}° = ${a3 - a2}°`, ''],
              ['hela', `${a3}°`, 'Ljuset som når det tredje filtret är polariserat längs det andra, inte längs lodlinjen.'],
              ['andra', `${a2}°`, 'Den vinkeln är redan använd för det andra filtret.'],
              ['ingen', 'Ingen, varje filter halverar', 'Bara opolariserat ljus halveras. Efter det första filtret är ljuset polariserat.']]),
            num('I2', 'Intensiteten efter det andra filtret, i W/m²', I2, [[I0 * c2(a2), 'Det första filtret släpper igenom hälften av opolariserat ljus.'], [I0 / 2 * Math.cos(rad(a2)), 'Cosinus ska vara i kvadrat. Det är fältet som följer cos, inte intensiteten.'], [I0 / 4, 'Bara det första filtret halverar.']]),
            num('I3', 'Intensiteten efter det tredje filtret, i W/m²', I3, [[Math.round(I2 * c2(a3) * 1e9) / 1e9, 'Vinkeln ska mätas från det andra filtret.'], [I0 * c2(a2) * c2(a3 - a2), 'Det första filtret släpper igenom hälften.'], [I0 / 8, 'Bara det första filtret halverar.']]),
          ],
          steps: [
            tex`Det första filtret släpper igenom hälften av opolariserat ljus: $I_1=${I0}/2=${t(I0 / 2)}$ W/m². Nu är ljuset polariserat lodrätt.`,
            tex`$I_2=${t(I0 / 2)}\cdot\cos^2${a2}°=${t(I2)}$ W/m². Ljuset är nu polariserat ${a2}° från lodlinjen.`,
            tex`$I_3=${t(I2)}\cdot\cos^2(${a3}°-${a2}°)=${t(I3)}$ W/m².`,
            'Kontroll: intensiteten kan bara minska. Ideala filter lägger aldrig till ljus.',
          ],
        };
      },
    },
    {
      id: 'totalreflektion', method: 'polarization', title: 'Bryts ljuset eller totalreflekteras det?',
      signal: 'Ljus går från ett tätare till ett tunnare medium med en given vinkel.',
      relation: tex`$n_1\sin\theta_1=n_2\sin\theta_2$ och $\sin\theta_g=n_2/n_1$`,
      trap: 'Att sätta in vinkeln mot ytan. Snells lag räknar från normalen, så dra bort vinkeln från 90° först.',
      make(r) {
        const [from, n1, to, n2] = r.pick([['glas', 1.5, 'luft', 1], ['vatten', 1.33, 'luft', 1], ['plexiglas', 1.49, 'luft', 1], ['flintglas', 1.62, 'vatten', 1.33], ['glas', 1.52, 'vatten', 1.33], ['diamant', 2.42, 'vatten', 1.33]]);
        const critical = deg(Math.asin(n2 / n1));
        const surface = r.pick([true, false]);
        const incidence = Math.min(85, Math.max(5, Math.round(critical) + r.pick([-1, 1]) * r.int(3, 20)));
        const shown = surface ? 90 - incidence : incidence;
        const total = incidence > critical;
        return {
          given: { n1, n2, surface, shown },
          prompt: `<p>En ljusstråle i ${from} (n = ${say(n1)}) träffar en plan gränsyta mot ${to} (n = ${say(n2)}). Vinkeln mellan strålen och <strong>${surface ? 'ytan' : 'normalen'}</strong> är <strong>${shown}°</strong>.</p>`,
          fields: [
            num('infall', 'Infallsvinkeln i Snells lag, i grader', incidence, [[90 - incidence, surface ? 'Vinkeln är given mot ytan. Snells lag räknar från normalen.' : 'Vinkeln är redan given mot normalen.']]),
            num('grans', 'Gränsvinkeln för totalreflektion, i grader', critical, [[90 - critical, 'Gränsvinkeln räknas från normalen.'], [critical * Math.PI / 180, 'Det är i radianer. Ställ räknaren på grader.'], [n2 / n1, 'Det är sinus för gränsvinkeln. Ta arcsin.']]),
            choose(r, 'Vad händer med strålen?', total ? 'total' : 'bryts', [
              ['total', 'Den totalreflekteras', 'Infallsvinkeln är mindre än gränsvinkeln, så en del av ljuset kommer ut.'],
              ['bryts', 'En del bryts ut, bort från normalen', 'Infallsvinkeln är större än gränsvinkeln. Snells lag skulle kräva ett sinusvärde över 1.'],
              ['mot', 'En del bryts ut, mot normalen', `${to[0].toUpperCase() + to.slice(1)} har lägre brytningsindex än ${from}. Bryts strålen ut går den bort från normalen.`]], 'utfall'),
          ],
          steps: [
            surface ? `Normalen står vinkelrätt mot ytan. Infallsvinkeln är 90° − ${shown}° = ${incidence}°.` : `Vinkeln är redan given mot normalen: ${incidence}°.`,
            tex`Vid gränsvinkeln går den brutna strålen längs ytan, alltså 90°: $\sin\theta_g=${t(n2)}/${t(n1)}$ ger $\theta_g=${t(critical)}°$.`,
            total ? tex`${incidence}° är större än gränsvinkeln. Snells lag ger $\sin\theta_2=${t(n1 * Math.sin(rad(incidence)) / n2)}$, vilket är omöjligt. Allt ljus reflekteras.` : tex`${incidence}° är mindre än gränsvinkeln. $\sin\theta_2=${t(n1 * Math.sin(rad(incidence)) / n2)}$ ger $\theta_2=${t(deg(Math.asin(Math.min(1, n1 * Math.sin(rad(incidence)) / n2))))}°$, längre från normalen.`,
            'Totalreflektion kan bara ske på väg mot ett medium med lägre brytningsindex.',
          ],
        };
      },
    },
    {
      id: 'tunnfilm', method: 'interference', title: 'Tunnaste filmen som släcker eller förstärker',
      signal: 'Ett tunt skikt, reflekterat ljus och en våglängd.',
      relation: tex`Vägskillnad $2nt$ plus $\lambda/2$ för varje reflexion mot högre brytningsindex`,
      trap: 'Att kunna ett villkor utantill. Räkna först hur många av de två reflexionerna som vänder fasen. En vändning byter plats på ljust och mörkt.',
      make(r) {
        const film = r.pick([1.33, 1.38, 1.45, 1.5]);
        const flips = r.pick([1, 2]);
        const under = flips === 2 ? r.pick([1.6, 1.7, 1.8]) : r.pick([1, 1.2, 1.3]);
        const wave = r.int(42, 68) * 10;
        const dark = r.pick([true, false]);
        const quarter = wave / 4 / film;
        const half = wave / 2 / film;
        const answer = (flips === 2) === dark ? quarter : half;
        return {
          given: { film, under, wave, dark },
          prompt: `<p>En tunn film med n = <strong>${say(film)}</strong> har luft ovanför och ett material med n = <strong>${say(under)}</strong> under. Ljus med våglängden <strong>${wave} nm</strong> i vakuum faller in vinkelrätt uppifrån. Vilken är den tunnaste film, tjockare än noll, som ger <strong>${dark ? 'så lite' : 'så mycket'} reflekterat ljus</strong> som möjligt?</p>`,
          fields: [
            choose(r, 'Hur många av de två reflexionerna vänder fasen?', String(flips), [
              ['0', 'Ingen', 'Från luft till filmen ökar brytningsindex. Den reflexionen vänder fasen.'],
              ['1', 'En', 'Jämför index vid båda ytorna. Ljuset möter högre index två gånger.'],
              ['2', 'Båda', 'Jämför index vid den undre ytan. Där blir det lägre, så den reflexionen vänder inte fasen.']], 'fas'),
            choose(r, 'Vilken vägskillnad i filmen krävs?', answer === quarter ? 'halv' : 'hel', [
              ['halv', tex`$2nt=\lambda_0/2$`, 'Väg och fasvändning räknas ihop. Med den vägskillnaden blir det tvärtom mot vad som söks.'],
              ['hel', tex`$2nt=\lambda_0$`, 'Väg och fasvändning räknas ihop. Med den vägskillnaden blir det tvärtom mot vad som söks.'],
              ['utan', tex`$2t=\lambda_0/2$`, 'Våglängden är kortare inne i filmen, så brytningsindex måste vara med.']]),
            num('t', 'Filmens tjocklek, i nm', answer, [[answer === quarter ? half : quarter, 'Du har räknat fasvändningarna fel. Det här ger motsatt resultat.'], [answer * film, 'Brytningsindex saknas. Våglängden i filmen är λ₀/n.'], [answer * 2, 'Ljuset går genom filmen två gånger, ned och upp.']]),
          ],
          steps: [
            `Övre ytan: från 1 till ${say(film)}, högre index, så fasen vänds. Undre ytan: från ${say(film)} till ${say(under)}, ${flips === 2 ? 'också högre, så även den vänds' : 'lägre index, så ingen vändning'}.`,
            flips === 2 ? 'Två vändningar tar ut varandra. Då avgör bara vägen genom filmen.' : 'En vändning motsvarar en halv våglängd extra. Den byter plats på villkoren för ljust och mörkt.',
            `Du vill ha ${dark ? 'utsläckning, alltså en halv våglängds' : 'förstärkning, alltså en hel eller ingen'} total skillnad. Vägen måste därför vara ${answer === quarter ? 'en halv' : 'en hel'} våglängd: ${answer === quarter ? '2nt = λ₀/2' : '2nt = λ₀'}.`,
            tex`$t=\frac{\lambda_0}{${answer === quarter ? 4 : 2}n}=\frac{${wave}}{${answer === quarter ? 4 : 2}\cdot${t(film)}}=${t(answer)}$ nm.`,
          ],
        };
      },
    },
    {
      id: 'spaltval', method: 'diffraction', title: 'Dubbelspalt, enkelspalt, gitter eller rund öppning?',
      signal: 'Ljus passerar en öppning och bildar ett mönster. Vad öppningen är avgör formeln.',
      relation: tex`Ljust: $d\sin\theta=m\lambda$. Mörkt från en spalt: $a\sin\theta=m\lambda$. Rund: $\theta=1{,}22\lambda/D$`,
      trap: 'Att använda samma formel till allt. Uttrycken ser likadana ut, men ger ljusa linjer för flera spalter och mörka för en enda.',
      make(r) {
        const kind = r.pick(['dubbel', 'enkel', 'gitter', 'rund']);
        const wave = r.int(42, 68) * 10;
        const L = kind === 'rund' ? r.int(5, 40) * 100 : r.int(10, 30) / 10;
        const m = r.pick([1, 2]);
        const size = kind === 'dubbel' ? r.int(10, 50) / 100 : kind === 'enkel' ? r.int(5, 30) / 100 : kind === 'gitter' ? r.pick([100, 200, 300, 400, 500]) : r.int(2, 20);
        const lam = wave * 1e-9;
        const sine = kind === 'gitter' ? m * lam * size * 1000 : m * lam / (size / 1000);
        const y = kind === 'gitter' ? L * Math.tan(Math.asin(sine)) * 100 : kind === 'rund' ? 1.22 * lam / (size / 1000) * L * 1000 : L * Math.tan(Math.asin(sine)) * 1000;
        const about = {
          dubbel: `Två smala spalter med avståndet <strong>${say(size)} mm</strong> belyses med ljus av våglängden <strong>${wave} nm</strong>. Skärmen är <strong>${say(L)} m</strong> bort. Hur långt från mitten ligger den ljusa linjen nummer <strong>${m}</strong>? Mittlinjen är nummer 0.`,
          enkel: `En enda spalt med bredden <strong>${say(size)} mm</strong> belyses med ljus av våglängden <strong>${wave} nm</strong>. Skärmen är <strong>${say(L)} m</strong> bort. Hur långt från mitten ligger det mörka bandet nummer <strong>${m}</strong>?`,
          gitter: `Ett gitter med <strong>${size} linjer per mm</strong> belyses vinkelrätt med ljus av våglängden <strong>${wave} nm</strong>. Skärmen är <strong>${say(L)} m</strong> bort. Hur långt från mitten ligger den ljusa linjen av ordning <strong>${m}</strong>?`,
          rund: `En kamera har en rund öppning med diametern <strong>${size} mm</strong>. Den ser två små lampor på avståndet <strong>${L} m</strong>. Ljuset har våglängden <strong>${wave} nm</strong>. Hur nära varandra kan lamporna sitta och ändå gå att skilja åt enligt Rayleighs kriterium?`,
        }[kind];
        return {
          given: { kind, wave, L, m, size },
          prompt: `<p>${about}</p>`,
          fields: [
            choose(r, 'Vilket villkor gäller?', kind, [
              ['dubbel', tex`$d\sin\theta=m\lambda$ ger ljust, avståndet $d$ är givet`, kind === 'gitter' ? 'Villkoret är detsamma, men d är inte givet. Räkna fram det ur linjetätheten.' : 'Här finns inte två spalter med ett givet avstånd mellan sig.'],
              ['enkel', tex`$a\sin\theta=m\lambda$ ger mörkt, $a$ är spaltens bredd`, 'Det gäller en enda avlång spalt. Då är det de mörka banden som följer formeln.'],
              ['gitter', tex`$d\sin\theta=m\lambda$ ger ljust, $d$ fås ur linjetätheten`, 'Det kräver ett gitter med given linjetäthet.'],
              ['rund', tex`$\theta_{\min}=1{,}22\,\lambda/D$`, 'Faktorn 1,22 hör till en rund öppning och frågan om vad som går att skilja åt.']]),
            num('y', kind === 'gitter' ? 'Avståndet, i cm' : 'Avståndet, i mm', y, kind === 'gitter'
              ? [...(sine > 0.18 ? [[L * sine * 100, 'Vinkeln är för stor för y = L sin θ. Räkna ut θ och ta L tan θ.']] : []), [L * Math.tan(Math.asin(Math.min(1, lam * size * 1000 * (3 - m)))) * 100, 'Kontrollera ordningen m.'], [y / 100, 'Det är i meter.']]
              : kind === 'rund' ? [[y / 1.22, 'Faktorn 1,22 för en rund öppning saknas.'], [y / 1000, 'Det är i meter.']]
                : [[kind === 'enkel' ? y * (m + 0.5) / m : y * (m - 0.5) / m, kind === 'enkel' ? 'Så räknar du ungefär fram ett svagt ljust band. De mörka ligger på hela m.' : 'Det är en mörk linje. De ljusa ligger på hela m.'], [y * 1.22, 'Faktorn 1,22 gäller bara runda öppningar.'], [y / 1000, 'Det är i meter.']]),
          ],
          steps: [
            { dubbel: 'Två spalter: ljuset förstärks där vägskillnaden är ett helt antal våglängder.', enkel: 'En spalt: ljuset från spaltens olika delar släcker ut varandra parvis där kanternas vägskillnad är ett helt antal våglängder. Därför är det mörkt.', gitter: `Gitter: avståndet mellan linjerna är 1/${size} mm = ${significant(1e6 / size)} nm. Varje hel våglängds vägskillnad ger en skarp ljus linje.`, rund: 'Rund öppning: Rayleighs kriterium säger att den ena lampans mitt får ligga tidigast i den andras första mörka ring.' }[kind],
            kind === 'rund' ? tex`$\theta_{\min}=1{,}22\cdot\frac{${t(lam)}}{${t(size / 1000)}}=${t(1.22 * lam / (size / 1000))}$ rad.` : tex`$\sin\theta=${kind === 'gitter' ? tex`\frac{${m}\cdot${t(lam)}}{${t(1 / (size * 1000))}}` : tex`\frac{${m}\cdot${t(lam)}}{${t(size / 1000)}}`}=${t(sine)}$.`,
            kind === 'gitter' ? tex`$\theta=${t(deg(Math.asin(sine)))}°$. Vinkeln är inte liten, så använd $y=L\tan\theta=${t(y)}$ cm.` : kind === 'rund' ? tex`Avståndet är $L\theta=${L}\cdot${t(1.22 * lam / (size / 1000))}$ m $=${t(y)}$ mm.` : tex`Vinkeln är liten, så $y\approx L\sin\theta=${t(y)}$ mm.`,
          ],
        };
      },
    },
    {
      id: 'gitterordning', method: 'diffraction', title: 'Hur många linjer ger gittret?',
      signal: 'Frågan om högsta ordning eller hur många ljusa linjer som syns.',
      relation: tex`$|m|\lambda/d\le1$ ger högsta $m$, och antalet linjer är $2m_{\max}+1$`,
      trap: 'Att avrunda uppåt eller glömma mittlinjen. En ordning finns bara om sinusvärdet är högst 1, och linjerna finns på båda sidor.',
      make(r) {
        let lines, wave, ratio;
        /* Ett helt tal lägger högsta ordningen i exakt 90°, längs gittret. Då går det att tvista om den syns. */
        do {
          lines = r.pick([100, 150, 200, 250, 300, 400, 500, 600]);
          wave = r.int(41, 69) * 10;
          ratio = 1e6 / lines / wave;
        } while (Math.abs(ratio - Math.round(ratio)) < 1e-9);
        const top = Math.floor(ratio);
        return {
          given: { lines, wave },
          prompt: `<p>Ett gitter har <strong>${lines} linjer per mm</strong> och belyses vinkelrätt med ljus av våglängden <strong>${wave} nm</strong>. Anta att alla linjer som kan bildas också är starka nog att synas.</p>`,
          fields: [
            choose(r, 'Vad begränsar antalet ordningar?', 'sinus', [
              ['sinus', tex`$\sin\theta$ kan inte bli större än 1`, ''],
              ['liten', tex`Vinkeln måste vara liten, $\sin\theta\approx\theta$`, 'Det är en förenkling i räkningen, inget krav på ljuset. Gitter ger ofta stora vinklar.'],
              ['bredd', 'Gittrets bredd', 'Bredden avgör hur skarpa linjerna är, inte hur många ordningar som finns.'],
              ['rayleigh', tex`Rayleighs kriterium, $1{,}22\,\lambda/D$`, 'Det handlar om att skilja två punkter åt genom en rund öppning.']]),
            { id: 'top', label: 'Högsta ordningen', kind: 'int', answer: top, traps: [[top + 1, `Du avrundade uppåt. Ordning ${top + 1} kräver sin θ över 1.`], [2 * top + 1, 'Det är antalet linjer.']] },
            { id: 'antal', label: 'Antalet ljusa linjer totalt', kind: 'int', answer: 2 * top + 1, traps: [[2 * top, 'Mittlinjen, m = 0, är också en linje.'], [top, 'Linjerna finns på båda sidor om mitten.'], [top + 1, 'Du räknade bara ena sidan och mitten.']] },
          ],
          steps: [
            tex`Avståndet mellan linjerna är $d=1/${lines}$ mm $=${t(1e6 / lines)}$ nm.`,
            tex`$d\sin\theta=m\lambda$ och $\sin\theta\le1$ ger $m\le d/\lambda=${t(1e6 / lines)}/${wave}=${t(ratio)}$.`,
            `Ordningen är ett heltal, så den högsta är ${top}. Avrunda alltid nedåt.`,
            `Linjerna är m = −${top} till +${top} med 0 i mitten: 2 · ${top} + 1 = ${2 * top + 1}.`,
          ],
        };
      },
    },
    {
      id: 'tvalinser', method: 'optics', title: 'Bild genom två linser',
      signal: 'Två linser på rad och frågan var slutbilden hamnar.',
      relation: tex`$\frac1f=\frac1s+\frac1{s'}$ för en lins i taget, med $s_2=d-s_1'$ och $M=M_1M_2$`,
      trap: 'Att använda första bildavståndet direkt som objektavstånd för den andra linsen. Avståndet mellan linserna måste med.',
      make(r) {
        let f1, f2, d, s1, b1, s2, b2;
        do {
          f1 = r.int(5, 20);
          f2 = r.pick([1, 1, -1]) * r.int(5, 25);
          s1 = f1 + r.int(3, 40);
          d = r.int(10, 80);
          b1 = 1 / (1 / f1 - 1 / s1);
          s2 = d - b1;
          b2 = 1 / (1 / f2 - 1 / s2);
        } while (Math.abs(s2) < 3 || Math.abs(s2 - f2) < 2 || Math.abs(b2) > 150 || Math.abs(b2) < 2 || b1 > 120);
        const M = b1 / s1 * b2 / s2;
        const naive = 1 / (1 / f2 - 1 / b1);
        return {
          given: { f1, f2, d, s1 },
          prompt: `<p>Ett föremål står <strong>${s1} cm</strong> framför en tunn samlingslins med brännvidden <strong>+${f1} cm</strong>. <strong>${d} cm</strong> bakom den sitter en tunn ${f2 > 0 ? 'samlingslins' : 'spridningslins'} med brännvidden <strong>${f2 > 0 ? '+' : '−'}${Math.abs(f2)} cm</strong>. Räkna verkliga avstånd som positiva och virtuella som negativa.</p>`,
          fields: [
            num('b1', 'Första linsens bildavstånd, i cm', b1, [[1 / b1, 'Du har räknat ut 1/s′. Invertera.'], [1 / (1 / f1 + 1 / s1), 'Teckenfel: 1/s′ = 1/f − 1/s.']]),
            choose(r, 'Vilket objektavstånd gäller för den andra linsen?', 'skillnad', [
              ['skillnad', tex`$d-s_1'$`, ''],
              ['samma', tex`$s_1'$`, 'Det mäts från den första linsen. Räkna om så att avståndet utgår från den andra.'],
              ['summa', tex`$d+s_1'$`, 'Den första bilden ligger bakom den första linsen, alltså på väg mot den andra. Dra bort.'],
              ['borjan', tex`$d+s_1$`, 'Den andra linsen avbildar den första bilden, inte det ursprungliga föremålet.']]),
            num('b2', 'Slutbildens läge räknat från den andra linsen, i cm med tecken', b2, [
              ...(Number.isFinite(naive) ? [[naive, 'Du använde första bildavståndet som objektavstånd. Räkna från den andra linsen.']] : []), [-b2, 'Beloppet stämmer men tecknet är fel. Kontrollera tecknet på f och s.'], [1 / (1 / f2 + 1 / s2), 'Teckenfel: 1/s′ = 1/f − 1/s.']]),
            num('M', 'Total förstoring, med tecken', M, [[-M, 'Teckenfel. Varje lins ger M = −s′/s, och två minus tar ut varandra.'], [-b1 / s1 - b2 / s2, 'Förstoringarna ska multipliceras, inte adderas.']]),
          ],
          steps: [
            tex`Lins 1: $\frac1{s_1'}=\frac1{${f1}}-\frac1{${s1}}$ ger $s_1'=${t(b1)}$ cm och $M_1=-s_1'/s_1=${t(-b1 / s1)}$.`,
            tex`Objektavstånd för lins 2: $s_2=${d}-${t(b1)}=${t(s2)}$ cm.${s2 < 0 ? ' Det är negativt: ljuset når linsen innan bilden hunnit bildas, ett virtuellt objekt.' : ''}`,
            tex`Lins 2: $\frac1{s_2'}=\frac1{${f2 < 0 ? `(${f2})` : f2}}-\frac1{${s2 < 0 ? `(${t(s2)})` : t(s2)}}$ ger $s_2'=${t(b2)}$ cm. Bilden är ${b2 > 0 ? 'verklig och ligger bakom' : 'virtuell och ligger framför'} den andra linsen.`,
            tex`$M_2=-s_2'/s_2=${t(-b2 / s2)}$ och $M=M_1M_2=${t(M)}$. Bilden är ${M > 0 ? 'rättvänd' : 'upp och ned'} och ${Math.abs(M) > 1 ? 'förstorad' : 'förminskad'}.`,
          ],
        };
      },
    },
  ];

  return { ...core.collection(types), constants };
});
