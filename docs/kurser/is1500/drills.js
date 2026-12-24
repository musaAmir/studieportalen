/* Övningsgenerator för IS1500. Ren logik utan DOM, så att den kan testas i Node.
   Samma typ och samma frö (seed) ger alltid samma uppgift. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.IS1500Drills = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  'use strict';

  /* ---------- Slump och talformat ---------- */
  function generator(seed) {
    let state = seed >>> 0;
    const next = () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const int = (min, max) => min + Math.floor(next() * (max - min + 1));
    const pick = list => list[int(0, list.length - 1)];
    const shuffle = list => {
      const copy = [...list];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = int(0, i);
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };
    return { int, pick, shuffle };
  }

  const hex = (n, digits = 0) => '0x' + n.toString(16).toUpperCase().padStart(digits, '0');
  const bin = (n, digits = 0) => n.toString(2).padStart(digits, '0');
  const minus = n => String(n).replace('-', '−');
  const big = n => n.toLocaleString('sv-SE').replace(/\s/g, '\u00a0');
  const decimal = n => String(Math.round(n * 100) / 100).replace('.', ',');
  const code = text => `<code>${text}</code>`;
  const block = text => `<pre><code>${text}</code></pre>`;
  const bits = (word, high, low) => Math.floor(word / 2 ** low) % 2 ** (high - low + 1);
  const table = (head, rows) =>
    '<div class="table-wrap"><table class="drill-table"><thead><tr>' +
    head.map(cell => `<th scope="col">${cell}</th>`).join('') + '</tr></thead><tbody>' +
    rows.map(row => '<tr>' + row.map(cell => `<td>${cell}</td>`).join('') + '</tr>').join('') +
    '</tbody></table></div>';

  /* ---------- Rättning ---------- */
  function parse(kind, raw) {
    const text = String(raw ?? '').replace(/[\s\u00a0_]/g, '').replace(/[−–]/g, '-').toLowerCase();
    if (kind === 'bin') return /^(0b)?[01]+$/.test(text) ? parseInt(text.replace(/^0b/, ''), 2) : NaN;
    if (kind === 'hex') return /^(0x)?[0-9a-f]+$/.test(text) ? parseInt(text.replace(/^0x/, ''), 16) : NaN;
    if (kind === 'dec') return /^-?\d+([.,]\d+)?$/.test(text) ? Number(text.replace(',', '.')) : NaN;
    if (/^0x[0-9a-f]+$/.test(text)) return parseInt(text.slice(2), 16);
    if (/^0b[01]+$/.test(text)) return parseInt(text.slice(2), 2);
    return /^-?\d+$/.test(text) ? Number(text) : NaN;
  }

  function check(field, raw) {
    if (field.kind === 'choice') return raw === field.answer;
    const value = parse(field.kind, raw);
    return field.kind === 'dec' ? Math.abs(value - field.answer) <= 0.0051 : value === field.answer;
  }

  function format(field) {
    if (field.kind === 'choice') return field.answer;
    if (field.kind === 'hex') return hex(field.answer, field.digits);
    if (field.kind === 'bin') return bin(field.answer, field.digits);
    if (field.kind === 'dec') return decimal(field.answer);
    return minus(field.answer);
  }

  /* ---------- Modeller som uppgifterna bygger på ---------- */
  const FUNCT3 = { addi: 0, add: 0, sub: 0, lw: 2, sw: 2 };
  const OPCODE = { addi: 0x13, add: 0x33, sub: 0x33, lw: 0x03, sw: 0x23 };

  function encode({ op, rd = 0, rs1 = 0, rs2 = 0, imm = 0 }) {
    const immediate = ((imm % 4096) + 4096) % 4096;
    const base = rs1 * 2 ** 15 + FUNCT3[op] * 2 ** 12 + OPCODE[op];
    if (op === 'sw') return bits(immediate, 11, 5) * 2 ** 25 + rs2 * 2 ** 20 + base + bits(immediate, 4, 0) * 2 ** 7;
    if (op === 'addi' || op === 'lw') return immediate * 2 ** 20 + base + rd * 2 ** 7;
    return (op === 'sub' ? 0x20 : 0) * 2 ** 25 + rs2 * 2 ** 20 + base + rd * 2 ** 7;
  }

  /* Klassisk femstegspipeline. Registerfilen skriver i första halvan av cykeln
     och läser i andra, så ID får ligga i samma cykel som producentens WB. */
  function pipeline(program) {
    const count = delay => {
      const decode = [];
      program.forEach((instruction, i) => {
        let cycle = i ? decode[i - 1] + 1 : 0;
        for (const source of instruction.src) {
          for (let j = i - 1; j >= 0; j--) {
            if (program[j].rd !== source) continue;
            cycle = Math.max(cycle, decode[j] + delay(program[j]));
            break;
          }
        }
        decode.push(cycle);
      });
      return decode.at(-1) - (program.length - 1);
    };
    return { forward: count(producer => producer.op === 'lw' ? 2 : 1), plain: count(() => 3) };
  }

  function cacheTrace({ size, block: blockSize, ways, addrs }) {
    const sets = size / blockSize / ways;
    const content = Array.from({ length: sets }, () => []);
    return addrs.map(address => {
      const number = Math.floor(address / blockSize);
      const index = number % sets;
      const tag = Math.floor(number / sets);
      const set = content[index];
      const position = set.indexOf(tag);
      const hit = position >= 0;
      if (hit) set.splice(position, 1);
      const evicted = !hit && set.length === ways ? set.shift() : null;
      set.push(tag);
      return { address, index, tag, hit, evicted };
    });
  }

  /* ---------- Uppgiftstyper ---------- */
  const types = [
    {
      id: 'tvakomplement', module: 'c-asm', title: 'Tvåkomplement och hex',
      idea: 'En byte är åtta bitar. För att få plats med negativa tal låter datorn den vänstra biten vara värd −128 i stället för +128. Hex är bara ett kortare sätt att skriva samma bitar: fyra bitar blir en hexsiffra.',
      make(r) {
        const n = r.pick([1, -1, -1]) * r.int(3, 126);
        const byte = (n + 256) % 256;
        const extended = n < 0 ? n + 2 ** 32 : n;
        const b = bin(byte, 8);
        return {
          given: { n },
          prompt: `<p>Talet <strong>${minus(n)}</strong> ska lagras i en <code>int8_t</code>, alltså 8 bitar med tvåkomplement.</p>`,
          fields: [
            { id: 'bin', label: 'De 8 bitarna', kind: 'bin', digits: 8, answer: byte },
            { id: 'hex', label: 'Samma byte i hex', kind: 'hex', digits: 2, answer: byte },
            { id: 'ext', label: 'Teckenutökat till 32 bitar, i hex', kind: 'hex', digits: 8, answer: extended },
          ],
          steps: [
            n < 0
              ? `Talet är negativt. Räkna ut 256 − ${-n} = ${byte}. Talet 256 är 2<sup>8</sup>, antalet mönster som 8 bitar kan bilda. Skriv ${byte} binärt: ${code(b)}.`
              : `Talet är positivt, så skriv det binärt som vanligt och fyll på med nollor till vänster tills du har 8 bitar: ${code(b)}.`,
            `Dela bitarna i två grupper om fyra: ${code(b.slice(0, 4))} och ${code(b.slice(4))}. De är ${parseInt(b.slice(0, 4), 2)} och ${parseInt(b.slice(4), 2)}, alltså hexsiffrorna ${hex(byte, 2).slice(2, 3)} och ${hex(byte, 2).slice(3)}. Svaret är ${code(hex(byte, 2))}, där ${code('0x')} bara betyder ”det här är hex”.`,
            `Teckenutökning betyder att den vänstra biten kopieras till alla nya platser. Här är den ${b[0]}, så de 24 nya bitarna blir ${b[0] === '1' ? 'ettor, det vill säga sex F' : 'nollor'}: ${code(hex(extended, 8))}. Värdet är fortfarande ${minus(n)}.`,
          ],
        };
      },
    },
    {
      id: 'minneslasning', module: 'c-asm', title: 'lb, lbu och lw från minnet',
      idea: 'Minnet är en lång rad byte med var sin adress. En läsinstruktion säger var den börjar läsa, hur många byte den tar och vad som händer med de bitar som blir över i registret.',
      make(r) {
        const bytes = r.shuffle([r.int(128, 254), r.int(128, 254), r.int(16, 127), r.int(16, 127)]);
        const k = r.pick([0, 1, 2, 3].filter(i => bytes[i] > 127));
        const base = r.int(0x100, 0x3ff) * 16;
        const signed = bytes[k] - 256;
        const word = bytes.reduce((sum, byte, i) => sum + byte * 2 ** (8 * i), 0);
        return {
          given: { bytes, k, base },
          prompt: `<p>Minnet innehåller byten nedan. Processorn är RISC-V och <em>little-endian</em>. Registret ${code('t2')} innehåller adressen ${code(hex(base))}.</p>` +
            table(['Adress', ...bytes.map((_, i) => code(hex(base + i)))], [['Byte', ...bytes.map(byte => code(hex(byte, 2)))]]),
          fields: [
            { id: 'lb', label: `${code(`lb t0, ${k}(t2)`)} ger värdet, decimalt med tecken`, kind: 'int', answer: signed },
            { id: 'lbu', label: `${code(`lbu t0, ${k}(t2)`)} ger värdet, decimalt`, kind: 'int', answer: bytes[k] },
            { id: 'lw', label: `${code('lw t0, 0(t2)')} ger registret, i hex`, kind: 'hex', digits: 8, answer: word },
          ],
          steps: [
            `${code(`${k}(t2)`)} betyder ”adressen i t2 plus ${k} byte”, alltså ${code(hex(base + k))}. Där ligger ${code(hex(bytes[k], 2))}.`,
            `${code('lb')} (load byte) teckenutökar. Biten längst till vänster i ${code(bin(bytes[k], 8))} är 1, så värdet är negativt: ${bytes[k]} − 256 = ${minus(signed)}.`,
            `${code('lbu')} har ett u för unsigned, utan tecken. Resten av registret fylls med nollor och värdet blir ${bytes[k]}.`,
            `${code('lw')} (load word) läser fyra byte. Little-endian betyder att byten på <strong>lägst</strong> adress hamnar längst till <strong>höger</strong>. Läs därför tabellen från höger till vänster: ${code(hex(word, 8))}.`,
          ],
        };
      },
    },
    {
      id: 'pekare', module: 'c-asm', title: 'Pekare och arrayer i C',
      idea: 'En pekare är en variabel som innehåller en adress. När du lägger till 1 flyttar C dig till nästa element, inte till nästa byte. För int är ett element 4 byte.',
      make(r) {
        const values = Array.from({ length: 6 }, () => r.pick([1, 1, -1]) * r.int(2, 60));
        const i = r.int(1, 3);
        const back = -r.int(1, i);
        const fwd = r.int(1, 5 - i);
        const base = r.int(0x200, 0x7ff) * 16;
        const at = i + fwd;
        return {
          given: { values, i, back, fwd, base },
          prompt: `<p>En ${code('int')} är 4 byte. Arrayen ${code('a')} börjar på adressen ${code(hex(base))}.</p>` +
            block(`int a[] = {${values.join(', ')}};\nint *p = &amp;a[${i}];`),
          fields: [
            { id: 'v1', label: `Värdet av ${code(`p[${back}]`)}`, kind: 'int', answer: values[i + back] },
            { id: 'v2', label: `Värdet av ${code(`*(p + ${fwd})`)}`, kind: 'int', answer: values[at] },
            { id: 'adr', label: `Adressen ${code(`p + ${fwd}`)}, i hex`, kind: 'hex', digits: 4, answer: base + 4 * at },
          ],
          steps: [
            `${code('&amp;')} betyder ”adressen till”. ${code(`p = &amp;a[${i}]`)} gör alltså att p pekar på ${code(`a[${i}]`)}, som är ${minus(values[i])}. Räkna från 0: det första elementet heter ${code('a[0]')}.`,
            `${code(`p[${back}]`)} är elementet ${-back} steg före p: ${code(`a[${i} − ${-back}] = a[${i + back}]`)} = ${minus(values[i + back])}.`,
            `Stjärnan i ${code(`*(p + ${fwd})`)} betyder ”värdet på den adressen”. Det är ${code(`a[${i} + ${fwd}] = a[${at}]`)} = ${minus(values[at])}.`,
            `Utan stjärna är ${code(`p + ${fwd}`)} en adress. ${code(`a[${at}]`)} ligger ${at} · 4 = ${4 * at} byte efter starten: ${code(hex(base))} + ${4 * at} = ${code(hex(base + 4 * at, 4))}.`,
          ],
        };
      },
    },
    {
      id: 'maskinkod', module: 'c-asm', title: 'Från RISC-V-instruktion till maskinkod',
      idea: 'Processorn läser inte texten ”addi”. Varje instruktion packas i 32 bitar, där bestämda platser säger vad som ska göras och vilka register som används. Du fyller i ett formulär med fasta rutor.',
      make(r) {
        const op = r.pick(['addi', 'lw', 'sw', 'add', 'sub']);
        const [rd, rs1, rs2] = r.shuffle([5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 28, 29, 30, 31]);
        const memory = op === 'lw' || op === 'sw';
        const imm = r.pick([1, 1, -1]) * (memory ? 4 * r.int(1, 60) : r.int(1, 200));
        const ins = op === 'sw' ? { op, rs1, rs2, imm } : memory || op === 'addi' ? { op, rd, rs1, imm } : { op, rd, rs1, rs2 };
        const word = encode(ins);
        const text = op === 'addi' ? `addi x${rd}, x${rs1}, ${imm}`
          : op === 'lw' ? `lw x${rd}, ${imm}(x${rs1})`
            : op === 'sw' ? `sw x${rs2}, ${imm}(x${rs1})`
              : `${op} x${rd}, x${rs1}, x${rs2}`;
        const layouts = {
          I: [['imm[11:0]', 31, 20], ['rs1', 19, 15], ['funct3', 14, 12], ['rd', 11, 7], ['opcode', 6, 0]],
          S: [['imm[11:5]', 31, 25], ['rs2', 24, 20], ['rs1', 19, 15], ['funct3', 14, 12], ['imm[4:0]', 11, 7], ['opcode', 6, 0]],
          R: [['funct7', 31, 25], ['rs2', 24, 20], ['rs1', 19, 15], ['funct3', 14, 12], ['rd', 11, 7], ['opcode', 6, 0]],
        };
        const letter = op === 'sw' ? 'S' : ins.imm === undefined ? 'R' : 'I';
        const layout = layouts[letter];
        const cells = layout.map(([, high, low]) => bin(bits(word, high, low), high - low + 1));
        const joined = bin(word, 32);
        return {
          given: { ins },
          prompt: `<p>Översätt instruktionen till ett 32-bitars maskinord:</p>${block(text)}` +
            `<p>Den har ${letter}-format. Bitnumren står under namnen.</p>` +
            table(layout.map(([name, high, low]) => `${name}<small>${high}–${low}</small>`),
              [layout.map(([name]) => name === 'opcode' ? code(bin(OPCODE[op], 7)) : name === 'funct3' ? code(bin(FUNCT3[op], 3)) : name === 'funct7' ? code(op === 'sub' ? '0100000' : '0000000') : '?')]),
          fields: [{ id: 'word', label: 'Hela instruktionen i hex', kind: 'hex', digits: 8, answer: word }],
          steps: [
            `Tolka texten. ${op === 'sw' ? `x${rs2} är registret som sparas (rs2) och x${rs1} innehåller basadressen (rs1).` : `x${rd} tar emot resultatet (rd, destination).`} ${op === 'lw' ? `x${rs1} innehåller basadressen (rs1).` : op === 'addi' ? `x${rs1} är källan (rs1).` : op === 'sw' ? '' : `x${rs1} är första källan (rs1) och x${rs2} andra (rs2).`} Varje registernummer skrivs med 5 bitar, till exempel x${rs1} = ${code(bin(rs1, 5))}.`,
            ins.imm === undefined
              ? `Det finns inget tal i instruktionen. ${code('funct7')} skiljer add (${code('0000000')}) från sub (${code('0100000')}).`
              : `Talet ${minus(imm)} heter immediate och får 12 bitar med tvåkomplement: ${code(bin((imm + 4096) % 4096, 12))}.${op === 'sw' ? ` I S-format delas det: de 7 vänstra bitarna ${code(cells[0])} först och de 5 högra ${code(cells[4])} där rd annars står.` : ''}`,
            'Fyll i rutorna från vänster till höger:' + table(layout.map(([name]) => name), [cells.map(code)]),
            `Skriv alla 32 bitar i följd och dela dem i grupper om fyra: ${code(joined.match(/.{4}/g).join(' '))}. Varje grupp blir en hexsiffra: ${code(hex(word, 8))}.`,
          ],
        };
      },
    },
    {
      id: 'timer', module: 'io', title: 'Räkna ut TOP för en timer',
      idea: 'En timer är en räknare som ökar i jämn takt. Du bestämmer hur långt den ska räkna innan den börjar om. Eftersom den börjar på 0 är det sista talet ett mindre än antalet tick.',
      make(r) {
        const hz = r.pick([1, 2, 8, 16, 20, 30, 50, 80]) * 1e6;
        const ms = r.pick([1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500]);
        /* Välj bara prescalers som ger ett helt antal tick. */
        const prescale = r.pick([1, 2, 4, 8, 16].filter(divisor => hz * ms / 1000 % divisor === 0));
        const ticks = hz / prescale * ms / 1000;
        const top = ticks - 1;
        const high = Math.floor(top / 65536);
        const low = top % 65536;
        return {
          given: { hz, prescale, ms },
          prompt: `<p>En timer matas av en klocka på <strong>${hz / 1e6} MHz</strong>${prescale === 1 ? ' utan prescaler' : ` med prescaler <strong>${prescale}</strong>, så att den räknar upp en gång per ${prescale} klockcykler`}. Den räknar från 0 till och med ${code('TOP')} och börjar sedan om. Du vill ha ett avbrott med <strong>${ms} ms</strong> mellanrum.</p><p>${code('TOP')} skrivs till två 16-bitars register: ett för de höga 16 bitarna och ett för de låga.</p>`,
          fields: [
            { id: 'top', label: `${code('TOP')}, decimalt`, kind: 'int', answer: top },
            { id: 'high', label: 'Höga 16 bitarna, i hex', kind: 'hex', digits: 4, answer: high },
            { id: 'low', label: 'Låga 16 bitarna, i hex', kind: 'hex', digits: 4, answer: low },
          ],
          steps: [
            `MHz betyder miljoner per sekund. ${prescale === 1 ? `Timern räknar ${big(hz)} gånger per sekund.` : `Timern räknar ${big(hz)} / ${prescale} = ${big(hz / prescale)} gånger per sekund.`}`,
            `En millisekund är en tusendels sekund. Antal tick på ${ms} ms: ${big(hz / prescale)} · ${ms} / 1000 = ${big(ticks)}.`,
            `Talen 0, 1, 2, …, ${code('TOP')} är ${code('TOP + 1')} stycken. Därför är ${code('TOP')} = ${big(ticks)} − 1 = ${big(top)}.`,
            `I hex är det ${code(hex(top, 8))}. De fyra vänstra hexsiffrorna är de höga 16 bitarna, ${code(hex(high, 4))}. De fyra högra är de låga, ${code(hex(low, 4))}. I C: ${code('TOP &gt;&gt; 16')} och ${code('TOP &amp; 0xFFFF')}.`,
          ],
        };
      },
    },
    {
      id: 'bitmask', module: 'io', title: 'Sätt, nollställ och läs bitar',
      idea: 'Ett I/O-register är en rad strömbrytare. Du vill ofta ändra en enda utan att röra de andra. En mask är ett tal som pekar ut vilka bitar du menar.',
      make(r) {
        const reg = r.pick([0, 1]) * 128 + r.int(20, 107);
        const zeros = [0, 1, 2, 3, 4, 5, 6, 7].filter(i => bits(reg, i, i) === 0);
        const ones = [0, 1, 2, 3, 4, 5, 6, 7].filter(i => bits(reg, i, i) === 1);
        const on = r.pick(zeros);
        const off = r.pick(ones);
        const lo = r.int(1, 5);
        const field = bits(reg, lo + 2, lo);
        return {
          given: { reg, on, off, lo },
          prompt: `<p>Ett 8-bitars register innehåller ${code(hex(reg, 2))}. Bitarna numreras från höger och börjar på 0. Räkna ut varje uttryck från det ursprungliga värdet.</p>${block(`uint8_t r = ${hex(reg, 2)};`)}`,
          fields: [
            { id: 'set', label: `${code(`r | (1 &lt;&lt; ${on})`)}, i hex`, kind: 'hex', digits: 2, answer: reg + 2 ** on },
            { id: 'clear', label: `${code(`r &amp; ~(1 &lt;&lt; ${off})`)}, i hex`, kind: 'hex', digits: 2, answer: reg - 2 ** off },
            { id: 'field', label: `${code(`(r &gt;&gt; ${lo}) &amp; 0x7`)}, decimalt`, kind: 'int', answer: field },
          ],
          steps: [
            `Skriv registret binärt: ${code(hex(reg, 2))} = ${code(bin(reg, 8))}. Biten längst till höger är bit 0.`,
            `${code(`1 &lt;&lt; ${on}`)} flyttar en etta ${on} steg åt vänster: ${code(bin(2 ** on, 8))}. Tecknet ${code('|')} betyder ELLER och tänder den biten utan att röra resten: ${code(bin(reg + 2 ** on, 8))} = ${code(hex(reg + 2 ** on, 2))}.`,
            `Tecknet ${code('~')} byter alla nollor och ettor, så masken blir ${code(bin(255 - 2 ** off, 8))}. Tecknet ${code('&amp;')} betyder OCH och släcker bit ${off} medan resten är kvar: ${code(bin(reg - 2 ** off, 8))} = ${code(hex(reg - 2 ** off, 2))}.`,
            `${code(`r &gt;&gt; ${lo}`)} flyttar allt ${lo} steg åt höger, så att bit ${lo} hamnar längst till höger. ${code('0x7')} är ${code('111')} och behåller bara tre bitar: ${code(bin(field, 3))} = ${field}. Det är bitarna ${lo + 2} till ${lo} i det ursprungliga värdet.`,
          ],
        };
      },
    },
    {
      id: 'sanningstabell', module: 'logik', title: 'Från uttryck till sanningstabell',
      idea: 'En krets utan minne ger alltid samma svar för samma insignaler. Därför räcker en tabell med alla kombinationer för att beskriva den helt. Tre insignaler ger 2 · 2 · 2 = 8 rader.',
      make(r) {
        const names = r.shuffle(['A', 'B', 'C']);
        const literal = i => {
          const negated = r.int(0, 1) === 1;
          return { name: names[i], negated, text: (negated ? '¬' : '') + names[i] };
        };
        const [x, y, z] = [literal(0), literal(1), literal(2)];
        const shape = r.pick(['and-or', 'or-and', 'xor-and', 'xor-or']);
        const [inner, outer] = { 'and-or': ['∧', '∨'], 'or-and': ['∨', '∧'], 'xor-and': ['⊕', '∧'], 'xor-or': ['⊕', '∨'] }[shape];
        const apply = (operator, a, b) => operator === '∧' ? a & b : operator === '∨' ? a | b : a ^ b;
        const expr = `(${x.text} ${inner} ${y.text}) ${outer} ${z.text}`;
        const rows = Array.from({ length: 8 }, (_, row) => {
          const input = { A: bits(row, 2, 2), B: bits(row, 1, 1), C: bits(row, 0, 0) };
          const value = part => input[part.name] ^ (part.negated ? 1 : 0);
          const middle = apply(inner, value(x), value(y));
          return { input, middle, out: apply(outer, middle, value(z)) };
        });
        const answer = parseInt(rows.map(row => row.out).join(''), 2);
        const words = { '∧': 'OCH: 1 bara när båda är 1', '∨': 'ELLER: 1 när minst en är 1', '⊕': 'XOR: 1 när de är olika' };
        return {
          given: { expr },
          prompt: `<p>En krets har insignalerna A, B och C och utsignalen</p>${block(`Y = ${expr}`)}<p>Gå igenom raderna ABC = 000, 001, 010, 011, 100, 101, 110, 111 i den ordningen. Skriv Y för varje rad som åtta siffror i följd.</p>`,
          fields: [{ id: 'y', label: 'Y-kolumnen uppifrån och ned, 8 bitar', kind: 'bin', digits: 8, answer }],
          steps: [
            `Tecknen i uttrycket: ${code('¬')} byter 0 mot 1 och tvärtom. ${code(inner)} är ${words[inner]}. ${code(outer)} är ${words[outer]}.`,
            `Räkna parentesen först, i en egen kolumn, och sedan Y:` +
              table(['A', 'B', 'C', `${x.text} ${inner} ${y.text}`, 'Y'], rows.map(({ input, middle, out }) => [input.A, input.B, input.C, middle, `<strong>${out}</strong>`])),
            `Läs Y uppifrån och ned: ${code(bin(answer, 8))}.`,
          ],
        };
      },
    },
    {
      id: 'vippor', module: 'logik', title: 'Spåra D-vippor över klockflanker',
      idea: 'En D-vippa är ett minne för en bit. Den tar ett foto av sin ingång när klockan slår och visar fotot till nästa slag. Alla vippor fotograferar samtidigt, så de ser varandras gamla värden.',
      make(r) {
        const first = r.pick([
          { text: 'Q0', next: (x, q1, q0) => q0 },
          { text: '¬Q0', next: (x, q1, q0) => 1 - q0 },
        ]);
        const second = r.pick([
          { text: 'X ⊕ Q1', sign: '⊕', means: 'XOR: 1 när signalerna är olika', next: (x, q1) => x ^ q1 },
          { text: 'X ⊕ Q0', sign: '⊕', means: 'XOR: 1 när signalerna är olika', next: (x, q1, q0) => x ^ q0 },
          { text: 'X ∧ ¬Q1', sign: '∧', means: 'OCH: 1 bara när båda sidorna är 1', next: (x, q1) => x & (1 - q1) },
          { text: 'X ∨ Q1', sign: '∨', means: 'ELLER: 1 när minst en sida är 1', next: (x, q1) => x | q1 },
        ]);
        const inverted = first.text[0] === '¬' || second.text.includes('¬');
        const start = [r.int(0, 1), r.int(0, 1)];
        const input = [r.int(0, 1), r.int(0, 1), r.int(0, 1), r.int(0, 1)];
        const rows = [];
        let [q1, q0] = start;
        for (const x of input) {
          const before = { q1, q0 };
          [q1, q0] = [first.next(x, q1, q0), second.next(x, q1, q0)];
          rows.push({ x, before, q1, q0 });
        }
        return {
          given: { input, start, d1: first.text, d0: second.text },
          prompt: `<p>Två D-vippor delar klocka och reagerar på stigande flank. Ingångarna är kopplade så här:</p>${block(`D1 = ${first.text}\nD0 = ${second.text}`)}<p>${code(second.sign)} är ${second.means}.${inverted ? ` ${code('¬')} byter 0 mot 1 och tvärtom.` : ''} Från början är Q1 = ${start[0]} och Q0 = ${start[1]}. Insignalen X är <strong>${input.join(', ')}</strong> precis före de fyra flankerna.</p>`,
          fields: rows.map((row, i) => ({ id: 'q' + i, label: `Q1Q0 efter flank ${i + 1}`, kind: 'bin', digits: 2, answer: row.q1 * 2 + row.q0 })),
          steps: [
            'Rita en rad per flank. Räkna ut D1 och D0 från de <strong>gamla</strong> Q-värdena innan du byter något.',
            table(['Flank', 'X', 'Q1Q0 före', `D1 = ${first.text}`, `D0 = ${second.text}`, 'Q1Q0 efter'],
              rows.map((row, i) => [i + 1, row.x, `${row.before.q1}${row.before.q0}`, row.q1, row.q0, `<strong>${row.q1}${row.q0}</strong>`])),
            'Ett vanligt fel är att uppdatera Q1 först och sedan använda det nya värdet för D0. Det händer inte i kretsen, eftersom båda vipporna samplar på samma flank.',
          ],
        };
      },
    },
    {
      id: 'pipeline', module: 'processor', title: 'Räkna stall i en pipeline',
      idea: 'En pipeline är ett löpande band: nästa instruktion startar innan den förra är klar. Om en instruktion behöver ett resultat som inte finns än måste bandet vänta. En sådan väntecykel heter stall.',
      make(r) {
        let program;
        let result;
        do {
          const free = r.shuffle([5, 6, 7, 28, 29, 30]);
          const made = [];
          program = Array.from({ length: 4 }, (_, i) => {
            const source = () => made.length && r.int(0, 9) < 6 ? made[made.length - 1 - r.int(0, Math.min(1, made.length - 1))] : r.pick([10, 11, 12, 13]);
            const op = i < 3 ? r.pick(['lw', 'lw', 'add', 'sub', 'and']) : r.pick(['add', 'sub', 'or']);
            const src = op === 'lw' ? [source()] : [source(), source()];
            const rd = free[i];
            made.push(rd);
            const text = op === 'lw' ? `lw   x${rd}, ${4 * r.int(0, 8)}(x${src[0]})` : `${op.padEnd(4)} x${rd}, x${src[0]}, x${src[1]}`;
            return { op, rd, src, text };
          });
          result = pipeline(program);
        } while (result.plain === 0 || (result.forward === 0 && r.int(0, 3) > 0));
        const loadUse = program.slice(1).map((instruction, i) => ({ i, instruction }))
          .filter(({ i, instruction }) => program[i].op === 'lw' && instruction.src.includes(program[i].rd));
        const links = [];
        program.forEach((instruction, i) => {
          for (const source of new Set(instruction.src)) {
            for (let j = i - 1; j >= 0; j--) {
              if (program[j].rd !== source) continue;
              links.push(`rad ${i + 1} använder x${source} från rad ${j + 1}`);
              break;
            }
          }
        });
        const cycles = program.length + 4 + result.forward;
        return {
          given: { program },
          prompt: `<p>En klassisk femstegspipeline (IF, ID, EX, MEM, WB) kör koden nedan. Dataminnet svarar på en cykel. Registerfilen skriver i första halvan av en cykel och läser i andra.</p>${block(program.map((instruction, i) => `${i + 1}  ${instruction.text}`).join('\n'))}`,
          fields: [
            { id: 'fwd', label: 'Antal stall med full forwarding', kind: 'int', answer: result.forward },
            { id: 'cycles', label: 'Antal cykler totalt med forwarding', kind: 'int', answer: cycles },
            { id: 'plain', label: 'Antal stall helt utan forwarding', kind: 'int', answer: result.plain },
          ],
          steps: [
            `Leta beroenden, alltså register som skrivs och sedan läses: ${links.join('; ')}.`,
            `Forwarding skickar resultatet direkt till nästa ALU-steg. Då behövs stall bara när en ${code('lw')} följs <strong>direkt</strong> av en instruktion som använder det laddade värdet, eftersom värdet finns först efter MEM. ${loadUse.length ? `Det händer mellan ${loadUse.map(({ i }) => `rad ${i + 1} och ${i + 2}`).join(' samt mellan ')}: ${loadUse.length} stall.` : 'Det händer inte här: 0 stall.'}`,
            `Första instruktionen tar 5 cykler. Varje ny blir klar en cykel senare, plus alla stall: 5 + ${program.length - 1} + ${result.forward} = ${cycles}.`,
            `Utan forwarding måste producenten ha nått WB när konsumenten är i ID. Står de direkt efter varandra krävs 2 stall, med en instruktion emellan krävs 1 och med två emellan krävs 0. Ett stall skjuter också upp allt som kommer efter, så räkna uppifrån och ned. Totalt ${result.plain}.`,
          ],
        };
      },
    },
    {
      id: 'cachefalt', module: 'minne', title: 'Dela upp en adress för cachen',
      idea: 'En cache är ett litet, snabbt förråd. Adressen talar om tre saker: vilken byte i blocket (offset), vilken hylla blocket får ligga på (index) och vilket block det faktiskt är (tagg).',
      make(r) {
        const blockSize = r.pick([4, 8, 16, 32, 64]);
        const ways = r.pick([1, 1, 2, 4]);
        const sets = r.pick([4, 8, 16, 32, 64, 128]);
        const size = blockSize * ways * sets;
        const addr = r.int(0x1000, 0xffff);
        const offbits = Math.log2(blockSize);
        const idxbits = Math.log2(sets);
        const index = Math.floor(addr / blockSize) % sets;
        const tag = Math.floor(addr / blockSize / sets);
        const sizeText = size >= 1024 ? `${size / 1024} KiB` : `${size} byte`;
        const pattern = bin(addr, 16);
        const cut = 16 - offbits;
        return {
          given: { size, block: blockSize, ways, addr },
          prompt: `<p>En ${ways === 1 ? 'direktmappad' : `${ways}-vägs set-associativ`} cache rymmer <strong>${sizeText}</strong> data med <strong>${blockSize} byte per block</strong>. Adresserna är 32 bitar och pekar på byte. Processorn läser adressen ${code(hex(addr, 8))}.</p>`,
          fields: [
            { id: 'offbits', label: 'Antal offsetbitar', kind: 'int', answer: offbits },
            { id: 'idxbits', label: 'Antal indexbitar', kind: 'int', answer: idxbits },
            { id: 'tagbits', label: 'Antal taggbitar', kind: 'int', answer: 32 - offbits - idxbits },
            { id: 'index', label: 'Adressens index, decimalt', kind: 'int', answer: index },
            { id: 'tag', label: 'Adressens tagg, i hex', kind: 'hex', answer: tag },
          ],
          steps: [
            `Offset pekar ut en av ${blockSize} byte. 2<sup>${offbits}</sup> = ${blockSize}, så det behövs ${offbits} bitar.`,
            `Antal set är storleken delat med blockstorleken${ways === 1 ? '' : ' och antalet vägar'}: ${size} / ${blockSize}${ways === 1 ? '' : ` / ${ways}`} = ${sets}. ${ways === 1 ? 'I en direktmappad cache är varje set en enda rad.' : `Varje set har plats för ${ways} block.`} 2<sup>${idxbits}</sup> = ${sets} ger ${idxbits} indexbitar.`,
            `Taggen är resten av adressen: 32 − ${offbits} − ${idxbits} = ${32 - offbits - idxbits} bitar.`,
            `De 16 lägsta bitarna av adressen, delade från höger i offset, index och början av taggen: ${code(`${pattern.slice(0, Math.max(0, cut - idxbits))} | ${pattern.slice(Math.max(0, cut - idxbits), cut)} | ${pattern.slice(cut)}`)}. Resten av taggens bitar är nollor.`,
            `Mittendelen är index = ${index}. Den vänstra delen är taggen = ${code(hex(tag))}. Med räkning: ${addr} / ${blockSize} blir blocknummer ${Math.floor(addr / blockSize)} när du kastar resten. Delat med ${sets} ger det tagg ${tag} och rest ${index}.`,
          ],
        };
      },
    },
    {
      id: 'cachespar', module: 'minne', title: 'Spåra cacheträffar och missar',
      idea: 'Första gången du läser ett block måste det hämtas från det långsamma minnet: en miss. Ligger det kvar nästa gång är det en träff. Två block som ska till samma hylla kan tränga ut varandra.',
      make(r) {
        const blockSize = r.pick([8, 16, 32]);
        const ways = r.pick([1, 1, 2]);
        const sets = r.pick([2, 4]) * (ways === 1 ? 2 : 1);
        const size = blockSize * ways * sets;
        let addrs;
        let trace;
        do {
          const index = r.int(0, sets - 1);
          const pool = [0, 1, 2].slice(0, ways + 1).map(tag => (tag * sets + index) * blockSize);
          pool.push(((r.int(0, 1) * sets) + (index + 1) % sets) * blockSize);
          addrs = Array.from({ length: 6 }, () => r.pick(pool) + 4 * r.int(0, blockSize / 4 - 1));
          trace = cacheTrace({ size, block: blockSize, ways, addrs });
        } while (!trace.some(step => step.evicted !== null) || trace.filter(step => step.hit).length === 0);
        const options = [{ value: 'hit', label: 'Träff' }, { value: 'miss', label: 'Miss' }];
        return {
          given: { size, block: blockSize, ways, addrs },
          prompt: `<p>En tom ${ways === 1 ? 'direktmappad' : '2-vägs set-associativ'} cache rymmer <strong>${size} byte</strong> med <strong>${blockSize} byte per block</strong>.${ways === 2 ? ' När ett set är fullt byts det block ut som inte använts på längst tid (LRU).' : ''} Programmet läser adresserna nedan i ordning.</p>`,
          fields: addrs.map((address, i) => ({ id: 'a' + i, label: `${i + 1}. ${code(hex(address, 2))}`, kind: 'choice', options, answer: trace[i].hit ? 'hit' : 'miss' })),
          steps: [
            `Antal set: ${size} / ${blockSize}${ways === 2 ? ' / 2' : ''} = ${sets}. Räkna blocknummer = adress / ${blockSize} utan rest. Index = blocknummer modulo ${sets}, alltså resten när du delar med ${sets}. Taggen är kvoten.`,
            'Håll reda på vilka taggar som ligger på varje index:' +
              table(['Adress', 'Index', 'Tagg', 'Resultat', 'Vad händer?'], trace.map(step => [code(hex(step.address, 2)), step.index, step.tag, `<strong>${step.hit ? 'Träff' : 'Miss'}</strong>`,
                step.hit ? 'Blocket låg kvar.' : step.evicted === null ? 'Platsen var ledig. Blocket hämtas.' : `Tränger ut tagg ${step.evicted}.`])),
            `${trace.filter(step => step.hit).length} träffar av ${trace.length}. Kom ihåg att hela blocket hämtas, så en annan adress i samma block ger träff.`,
          ],
        };
      },
    },
    {
      id: 'virtuell', module: 'minne', title: 'Översätt en virtuell adress',
      idea: 'Varje program tror att det har eget minne. Sidtabellen är en adressbok som säger var sidan egentligen ligger. Bara sidnumret översätts. Platsen inom sidan är densamma.',
      make(r) {
        const page = r.pick([1024, 4096, 4096, 4096, 16384]);
        const offsetBits = Math.log2(page);
        const vpns = r.shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 4).sort((a, b) => a - b);
        const ppns = r.shuffle([8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20]);
        const rows = vpns.map((vpn, i) => ({ vpn, ppn: ppns[i] }));
        const row = r.pick(rows);
        const off = r.int(16, page - 1);
        const va = row.vpn * page + off;
        const pa = row.ppn * page + off;
        return {
          given: { page, table: rows, va },
          prompt: `<p>Sidorna är <strong>${page / 1024} KiB</strong> (${page} byte). Processorn vill läsa den virtuella adressen ${code(hex(va, 4))}. En del av sidtabellen:</p>` +
            table(['Virtuellt sidnummer', 'Fysiskt sidnummer'], rows.map(entry => [code(hex(entry.vpn)), code(hex(entry.ppn))])),
          fields: [
            { id: 'vpn', label: 'Virtuellt sidnummer, i hex', kind: 'hex', answer: row.vpn },
            { id: 'off', label: 'Sidoffset, i hex', kind: 'hex', answer: off },
            { id: 'pa', label: 'Fysisk adress, i hex', kind: 'hex', answer: pa },
          ],
          steps: [
            `${page} = 2<sup>${offsetBits}</sup>, så de ${offsetBits} högra bitarna är offset. ${offsetBits === 12 ? 'En hexsiffra är 4 bitar, så offset är exakt de tre sista hexsiffrorna.' : `${offsetBits} är inte delbart med 4. Skriv därför adressen binärt innan du delar den: ${code(bin(row.vpn, 3) + ' | ' + bin(off, offsetBits))}.`}`,
            `Sidnummer: ${code(hex(va, 4))} delat med ${page} utan rest = ${code(hex(row.vpn))}. Resten är offset = ${code(hex(off))}.`,
            `Slå upp ${code(hex(row.vpn))} i tabellen: den fysiska sidan är ${code(hex(row.ppn))}.`,
            `Sätt ihop det fysiska sidnumret med samma offset: ${code(hex(row.ppn))} · ${page} + ${code(hex(off))} = ${code(hex(pa))}.`,
          ],
        };
      },
    },
    {
      id: 'amdahl', module: 'parallell', title: 'Amdahls lag',
      idea: 'Fler kärnor hjälper bara den del av arbetet som går att dela upp. Resten tar lika lång tid som förut och blir till slut det som bestämmer hela tiden.',
      make(r) {
        const percent = r.pick([40, 50, 60, 70, 75, 80, 90, 95]);
        const cores = r.pick([2, 4, 5, 8, 10, 16]);
        const total = r.pick([40, 60, 80, 100, 120, 200, 400]);
        const parallel = total * percent / 100;
        const serial = total - parallel;
        const time = serial + parallel / cores;
        return {
          given: { percent, cores, total },
          prompt: `<p>Ett program tar <strong>${total} s</strong> på en kärna. <strong>${percent} %</strong> av tiden går att parallellisera perfekt. Du kör det på <strong>${cores} kärnor</strong> och bortser från overhead.</p><p>Svara med högst två decimaler.</p>`,
          fields: [
            { id: 'time', label: `Tid på ${cores} kärnor, i sekunder`, kind: 'dec', answer: time },
            { id: 'speedup', label: 'Speedup', kind: 'dec', answer: total / time },
            { id: 'max', label: 'Högsta möjliga speedup med obegränsat antal kärnor', kind: 'dec', answer: total / serial },
          ],
          steps: [
            `Dela upp tiden. Parallell del: ${total} · ${decimal(percent / 100)} = ${decimal(parallel)} s. Seriell del, som bara en kärna kan göra: ${total} − ${decimal(parallel)} = ${decimal(serial)} s.`,
            `Bara den parallella delen delas med antalet kärnor: ${decimal(serial)} + ${decimal(parallel)} / ${cores} = ${decimal(time)} s.`,
            `Speedup är gammal tid delat med ny tid: ${total} / ${decimal(time)} ≈ ${decimal(total / time)}.`,
            `Med obegränsat många kärnor går den parallella delen mot 0 s. Kvar är ${decimal(serial)} s, så gränsen är ${total} / ${decimal(serial)} ≈ ${decimal(total / serial)}.`,
          ],
        };
      },
    },
  ];

  function create(id, seed) {
    const type = types.find(item => item.id === id);
    if (!type) throw new Error('Okänd uppgiftstyp: ' + id);
    return { type: id, seed, title: type.title, idea: type.idea, ...type.make(generator(seed)) };
  }

  /* Blandad övning: slumpa bland de typer som har minst antal rätt på första försöket. */
  function pickMixed(stats, seed, last) {
    const solved = id => stats?.[id]?.ratt || 0;
    const candidates = types.map(type => type.id).filter(id => id !== last);
    const least = Math.min(...candidates.map(solved));
    return generator(seed).pick(candidates.filter(id => solved(id) === least));
  }

  return { types: types.map(({ id, module, title }) => ({ id, module, title })), create, check, format, pickMixed, encode, pipeline, cacheTrace };
});
