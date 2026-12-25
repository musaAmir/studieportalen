/* Uppgifterna i IS1500:s övningsgenerator. Slump, rättning och urval finns i ../../drill-core.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../../drill-core.js'));
  else root.IS1500Drills = factory(root.DrillCore);
})(typeof globalThis !== 'undefined' ? globalThis : this, core => {
  'use strict';

  const { hex, bin, minus, decimal } = core;
  const big = n => n.toLocaleString('sv-SE').replace(/\s/g, '\u00a0');
  const code = text => `<code>${text}</code>`;
  const block = text => `<pre><code>${text}</code></pre>`;
  const bits = (word, high, low) => Math.floor(word / 2 ** low) % 2 ** (high - low + 1);
  const table = (head, rows) =>
    '<div class="table-wrap"><table class="drill-table"><thead><tr>' +
    head.map(cell => `<th scope="col">${cell}</th>`).join('') + '</tr></thead><tbody>' +
    rows.map(row => '<tr>' + row.map(cell => `<td>${cell}</td>`).join('') + '</tr>').join('') +
    '</tbody></table></div>';

  /* ---------- Modeller som uppgifterna bygger på ---------- */
  const FUNCT3 = { addi: 0, add: 0, sub: 0, lw: 2, sw: 2, beq: 0, bne: 1 };
  const OPCODE = { addi: 0x13, add: 0x33, sub: 0x33, lw: 0x03, sw: 0x23, beq: 0x63, bne: 0x63, jal: 0x6f };

  function encode({ op, rd = 0, rs1 = 0, rs2 = 0, imm = 0 }) {
    if (op === 'jal') {
      const jump = ((imm % 2 ** 21) + 2 ** 21) % 2 ** 21;
      return bits(jump, 20, 20) * 2 ** 31 + bits(jump, 10, 1) * 2 ** 21 + bits(jump, 11, 11) * 2 ** 20 + bits(jump, 19, 12) * 2 ** 12 + rd * 2 ** 7 + OPCODE.jal;
    }
    const immediate = ((imm % 4096) + 4096) % 4096;
    const base = rs1 * 2 ** 15 + FUNCT3[op] * 2 ** 12 + OPCODE[op];
    if (op === 'sw') return bits(immediate, 11, 5) * 2 ** 25 + rs2 * 2 ** 20 + base + bits(immediate, 4, 0) * 2 ** 7;
    if (op === 'beq' || op === 'bne') {
      const branch = ((imm % 8192) + 8192) % 8192;
      return bits(branch, 12, 12) * 2 ** 31 + bits(branch, 10, 5) * 2 ** 25 + rs2 * 2 ** 20 + base + bits(branch, 4, 1) * 2 ** 8 + bits(branch, 11, 11) * 2 ** 7;
    }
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
      trap: 'Att sätta ett minustecken framför bitarna eller att fylla på med nollor när ett negativt tal ska bli längre.',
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
      trap: 'Att läsa ett ord från vänster till höger. I little-endian ligger den minst betydande byten på lägst adress.',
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
            { id: 'lb', label: `${code(`lb t0, ${k}(t2)`)} ger värdet, decimalt med tecken`, kind: 'int', answer: signed, traps: [[bytes[k], 'Det är värdet utan tecken, som lbu ger. lb teckenutökar, så dra bort 256.']] },
            { id: 'lbu', label: `${code(`lbu t0, ${k}(t2)`)} ger värdet, decimalt`, kind: 'int', answer: bytes[k], traps: [[signed, 'Det är värdet med tecken, som lb ger. lbu fyller på med nollor.']] },
            { id: 'lw', label: `${code('lw t0, 0(t2)')} ger registret, i hex`, kind: 'hex', digits: 8, answer: word, traps: [[bytes.reduce((sum, byte) => sum * 256 + byte, 0), 'Byten står i omvänd ordning. Little-endian: lägst adress hamnar längst till höger.']] },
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
      trap: 'Att lägga till 1 byte när C lägger till ett helt element. I assembler måste du själv multiplicera med fyra.',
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
            { id: 'adr', label: `Adressen ${code(`p + ${fwd}`)}, i hex`, kind: 'hex', digits: 4, answer: base + 4 * at, traps: [[base + at, 'Du lade till antalet element. Varje int är 4 byte.'], [base + 4 * fwd, `Du räknade från arrayens början. p pekar redan på a[${i}].`]] },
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
      trap: 'Att skriva registren i samma ordning som i texten. I maskinkoden kommer rs2 först, sedan rs1 och sist rd.',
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
      id: 'avkodning', module: 'c-asm', title: 'Från maskinkod till instruktion',
      idea: 'Nu går du åt andra hållet: du får 32 bitar och ska läsa ut instruktionen. Börja alltid längst till höger. Opcode talar om vilket format det är, och först då vet du var de andra fälten ligger.',
      trap: 'Att läsa immediaten på samma plats i alla format. I S-format är den delad i två bitar runt rs2, rs1 och funct3.',
      make(r) {
        const op = r.pick(['addi', 'lw', 'sw', 'sw', 'add', 'sub']);
        const [rd, rs1, rs2] = r.shuffle([5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 28, 29, 30, 31]);
        const memory = op === 'lw' || op === 'sw';
        const imm = r.pick([1, -1]) * (memory ? 4 * r.int(1, 120) : r.int(3, 900));
        const ins = op === 'sw' ? { op, rs1, rs2, imm } : memory || op === 'addi' ? { op, rd, rs1, imm } : { op, rd, rs1, rs2 };
        const word = encode(ins);
        const pattern = bin(word, 32);
        const letter = op === 'sw' ? 'S' : ins.imm === undefined ? 'R' : 'I';
        const names = ['add', 'sub', 'addi', 'lw', 'sw'];
        const signed = (value, size) => value >= 2 ** (size - 1) ? value - 2 ** size : value;
        const top12 = bits(word, 31, 20);
        const answer = ins.imm ?? 0;
        const traps = [];
        if (letter === 'S') traps.push([signed(top12, 12), 'Du läste bitarna 31–20 som i I-format. I S-format ligger de fem lägsta immediatbitarna i 11–7.']);
        if (ins.imm < 0) traps.push([ins.imm + 4096, 'Rätt bitar, men den vänstra är 1. Dra bort 4096 för att få det negativa värdet.']);
        if (letter === 'R') traps.push([signed(top12, 12), 'Det här är R-format. Bitarna 31–20 är funct7 och rs2, inte en immediate.']);
        const text = op === 'sw' ? `sw x${rs2}, ${imm}(x${rs1})` : op === 'lw' ? `lw x${rd}, ${imm}(x${rs1})` : op === 'addi' ? `addi x${rd}, x${rs1}, ${imm}` : `${op} x${rd}, x${rs1}, x${rs2}`;
        return {
          given: { word, ins },
          prompt: `<p>I minnet ligger RV32I-ordet</p>${block(hex(word, 8))}<p>Tabellen räcker för att känna igen instruktionen.</p>` +
            table(['Instruktion', 'opcode', 'funct3', 'funct7'], [
              ['add', code('0110011'), code('000'), code('0000000')], ['sub', code('0110011'), code('000'), code('0100000')],
              ['addi', code('0010011'), code('000'), '–'], ['lw', code('0000011'), code('010'), '–'], ['sw', code('0100011'), code('010'), '–']]),
          fields: [
            { id: 'op', label: 'Vilken instruktion är det?', kind: 'choice', answer: op, options: names.map(value => ({ value, label: value, why: `Jämför opcode, de sju högra bitarna ${code(pattern.slice(25))}, med tabellen.${letter === 'R' ? ' För add och sub avgör funct7.' : ''}` })) },
            { id: 'rs1', label: 'Numret på rs1', kind: 'int', answer: rs1, traps: [[letter === 'S' ? bits(word, 11, 7) : rd, 'Du läste bitarna 11–7. rs1 ligger alltid i 19–15.'], ...(ins.rs2 === undefined ? [] : [[rs2, 'Det är rs2, bitarna 24–20. rs1 ligger i 19–15.']])] },
            { id: 'imm', label: 'Immediaten, decimalt med tecken. Skriv 0 om formatet saknar immediate', kind: 'int', answer, traps },
          ],
          steps: [
            `Skriv ordet binärt, fyra bitar per hexsiffra: ${code(pattern.match(/.{4}/g).join(' '))}.`,
            `De sju högra bitarna är opcode: ${code(pattern.slice(25))}. funct3 är bitarna 14–12: ${code(pattern.slice(17, 20))}. ${letter === 'R' ? `funct7 är ${code(pattern.slice(0, 7))}. ` : ''}Tabellen ger <strong>${op}</strong>, som har ${letter}-format.`,
            `rs1 är bitarna 19–15: ${code(pattern.slice(12, 17))} = ${rs1}.`,
            letter === 'R' ? 'R-format har två källregister och ingen immediate. Svaret är 0.'
              : `${letter === 'S' ? `Sätt ihop bitarna 31–25 och 11–7: ${code(pattern.slice(0, 7))} och ${code(pattern.slice(20, 25))}` : `Immediaten är bitarna 31–20: ${code(pattern.slice(0, 12))}`}. Som tvåkomplement är det ${minus(imm)}${imm < 0 ? ` (${imm + 4096} − 4096)` : ''}.`,
            `Hela instruktionen är ${code(text)}.`,
          ],
        };
      },
    },
    {
      id: 'hoppformat', module: 'c-asm', title: 'Hoppavstånd i B- och J-format',
      idea: 'En hoppinstruktion innehåller inte måladressen. Den innehåller hur långt det är dit, räknat i byte från hoppinstruktionen själv. Avståndet är alltid jämnt, så den lägsta biten sparas inte.',
      trap: 'Att räkna avståndet från nästa instruktion, eller i antal instruktioner. I RISC-V räknas det i byte från hoppets egen adress.',
      make(r) {
        const op = r.pick(['beq', 'bne', 'beq', 'jal']);
        const [rs1, rs2] = r.shuffle([5, 6, 7, 10, 11, 12, 13, 28, 29]);
        const pc = r.int(0x100, 0x3ff) * 16 + 4 * r.int(0, 3);
        const imm = r.pick([1, -1]) * 4 * (op === 'jal' ? r.int(3, 700) : r.int(3, 250));
        const target = pc + imm;
        const ins = op === 'jal' ? { op, rd: 1, imm } : { op, rs1, rs2, imm };
        const word = encode(ins);
        const jump = op === 'jal';
        const size = jump ? 21 : 13;
        const pattern = bin(((imm % 2 ** size) + 2 ** size) % 2 ** size, size);
        const at = i => pattern[size - 1 - i];
        const range = (high, low) => pattern.slice(size - 1 - high, size - low);
        const layout = jump
          ? [['imm[20]', 31, 31, at(20)], ['imm[10:1]', 30, 21, range(10, 1)], ['imm[11]', 20, 20, at(11)], ['imm[19:12]', 19, 12, range(19, 12)], ['rd', 11, 7, bin(1, 5)], ['opcode', 6, 0, '1101111']]
          : [['imm[12]', 31, 31, at(12)], ['imm[10:5]', 30, 25, range(10, 5)], ['rs2', 24, 20, bin(rs2, 5)], ['rs1', 19, 15, bin(rs1, 5)], ['funct3', 14, 12, bin(FUNCT3[op], 3)], ['imm[4:1]', 11, 8, range(4, 1)], ['imm[11]', 7, 7, at(11)], ['opcode', 6, 0, '1100011']];
        const text = jump ? 'jal  x1, mal' : `${op}  x${rs1}, x${rs2}, mal`;
        return {
          given: { ins, pc, target },
          prompt: `<p>Hoppet ligger på adressen ${code(hex(pc))} och etiketten ${code('mal')} på adressen ${code(hex(target))}.</p>${block(`${hex(pc)}:  ${text}`)}<p>Det är ${jump ? 'J' : 'B'}-format. Talen inom hakparentes är bitarna i avståndet.</p>` +
            table(layout.map(([name, high, low]) => `${name}<small>${high === low ? high : `${high}–${low}`}</small>`), [layout.map(([name, , , value]) => name === 'opcode' || name === 'funct3' ? code(value) : '?')]),
          fields: [
            { id: 'offset', label: 'Avståndet i byte, decimalt med tecken', kind: 'int', answer: imm, traps: [
              [imm - 4, 'Du räknade från nästa instruktion. RISC-V räknar från hoppets egen adress.'],
              [imm / 4, 'Det är antalet instruktioner. Avståndet anges i byte, alltså fyra gånger så mycket.'],
              [-imm, 'Avståndet är mål minus hopp. Ett hopp bakåt är negativt.']] },
            { id: 'word', label: 'Hela instruktionen i hex', kind: 'hex', digits: 8, answer: word, traps: [
              [encode({ ...ins, imm: imm - 4 }), 'Formatet stämmer, men avståndet är räknat från nästa instruktion.'],
              [encode({ ...ins, imm: imm * 2 }), 'Avståndet är ett steg för långt till vänster. Bit 0 sparas inte: börja på bit 1.'],
              ...(jump ? [] : [[encode({ ...ins, rs1: rs2, rs2: rs1 }), 'rs1 och rs2 har bytt plats. Det första registret i texten är rs1.']])] },
          ],
          steps: [
            `Avstånd = mål − hopp: ${code(hex(target))} − ${code(hex(pc))} = ${minus(imm)} byte.`,
            `Skriv avståndet med ${size} bitar i tvåkomplement: ${code(pattern)}. Biten längst till vänster är nummer ${size - 1} och den längst till höger är nummer 0. Bit 0 är alltid 0 och får ingen plats.`,
            'Plocka bitarna efter nummer och fyll i rutorna:' + table(layout.map(([name]) => name), [layout.map(([, , , value]) => code(value))]),
            `Skriv ihop och dela i grupper om fyra: ${code(bin(word, 32).match(/.{4}/g).join(' '))} = ${code(hex(word, 8))}.`,
            'Kontroll: bit 31 är avståndets tecken. Ett hopp bakåt börjar därför på hexsiffran 8 eller högre, och ett hopp framåt på 7 eller lägre.',
          ],
        };
      },
    },
    {
      id: 'konstant', module: 'c-asm', title: 'Ladda en 32-bitars konstant med lui och addi',
      idea: 'En instruktion är 32 bitar och kan inte innehålla ett helt 32-bitars tal. Därför byggs talet i två steg: lui lägger in de 20 övre bitarna och addi lägger till de 12 nedre.',
      trap: 'Att glömma att addi teckenutökar. När de tolv nedre bitarna börjar med en etta drar addi bort, och då måste lui få ett mer.',
      make(r) {
        const upper = r.int(0x10000, 0x7fffe);
        const lower = r.pick([0, 1, 1]) ? r.int(0x800, 0xfff) : r.int(0x010, 0x7ff);
        const value = upper * 4096 + lower;
        const low = lower >= 2048 ? lower - 4096 : lower;
        const high = (value - low) / 4096;
        return {
          given: { value },
          prompt: `<p>Registret ${code('t0')} ska få värdet ${code(hex(value, 8))} med två instruktioner:</p>${block('lui   t0, A\naddi  t0, t0, B')}`,
          fields: [
            { id: 'high', label: `A, fem hexsiffror`, kind: 'hex', digits: 5, answer: high, traps: low < 0 ? [[upper, 'De fem första hexsiffrorna räcker inte här. B blir negativt, så A måste vara ett större.']] : [[upper + 1, 'Lägg bara till ett när de tolv nedre bitarna börjar med en etta. Här börjar de med en nolla.']] },
            { id: 'low', label: 'B, decimalt med tecken', kind: 'int', answer: low, traps: low < 0 ? [[lower, 'Så stort tal ryms inte. addi tar −2048 till 2047. Dra bort 4096.']] : [[lower - 4096, 'Den vänstra av de tolv bitarna är 0, så talet är positivt.']] },
          ],
          steps: [
            `Dela talet efter fem hexsiffror: ${code(hex(upper, 5))} och ${code(hex(lower, 3))}. Tre hexsiffror är tolv bitar.`,
            low < 0
              ? `${code(hex(lower, 3))} = ${lower} är minst 2048, så den vänstra biten är 1. addi tolkar det som ${lower} − 4096 = ${minus(low)}.`
              : `${code(hex(lower, 3))} = ${lower} är mindre än 2048, så addi läser det som ett positivt tal: B = ${low}.`,
            low < 0
              ? `addi drar alltså bort ${-low}. Lägg till ett i den övre delen för att väga upp: A = ${code(hex(upper, 5))} + 1 = ${code(hex(high, 5))}.`
              : `Ingen justering behövs: A = ${code(hex(high, 5))}.`,
            `Kontroll: ${code(hex(high * 4096, 8))} ${low < 0 ? '−' : '+'} ${Math.abs(low)} = ${code(hex(value, 8))}.`,
          ],
        };
      },
    },
    {
      id: 'stacken', module: 'c-asm', title: 'Följ sp genom rekursiva anrop',
      idea: 'Varje funktionsanrop lånar en bit av stacken för att spara det som inte får försvinna, till exempel returadressen ra. Stacken växer mot lägre adresser, så att låna plats betyder att minska sp.',
      trap: 'Att öka sp i stället för att minska den, eller att räkna ett anrop för mycket. Det första anropet är redan ett av dem.',
      make(r) {
        const frame = r.pick([16, 32, 48]);
        const depth = r.int(3, 6);
        const start = 0x7ff00000 + r.int(0x100, 0xfff) * 16;
        const save = frame - 4;
        const sp = start - depth * frame;
        return {
          given: { frame, depth, start, save },
          prompt: `<p>Innan ${code('main')} anropar ${code('f')} är ${code('sp')} = ${code(hex(start, 8))}. Funktionen anropar sig själv tills <strong>${depth} anrop av f</strong> är aktiva samtidigt. Varje anrop börjar så här:</p>${block(`f:  addi  sp, sp, -${frame}\n    sw    ra, ${save}(sp)\n    sw    s0, ${save - 4}(sp)`)}`,
          fields: [
            { id: 'sp', label: `sp efter addi i det sista av de ${depth} anropen, i hex`, kind: 'hex', digits: 8, answer: sp, traps: [
              [start + depth * frame, 'Stacken växer nedåt. addi med ett negativt tal minskar sp.'],
              [start - (depth - 1) * frame, 'Ett anrop för lite. Även det sista har kört sin addi.'],
              [start - (depth + 1) * frame, `Ett anrop för mycket. Det är ${depth} anrop av f, och main räknas inte.`]] },
            { id: 'ra', label: 'Adressen där det sista anropet sparar ra, i hex', kind: 'hex', digits: 8, answer: sp + save, traps: [
              [sp, `sw ra, ${save}(sp) skriver ${save} byte ovanför sp, inte på sp.`],
              [start - frame + save, 'Det är det första anropets ra. Frågan gäller det sista.']] },
            { id: 'used', label: 'Stackutrymme som alla anrop av f använder tillsammans, i byte', kind: 'int', answer: depth * frame, traps: [[(depth - 1) * frame, 'Räkna med det sista anropet också.'], [depth * 8, 'Hela ramen är reserverad, även de byte som inte används.']] },
          ],
          steps: [
            `Varje anrop kör ${code(`addi sp, sp, -${frame}`)} en gång. ${depth} anrop tar ${depth} · ${frame} = ${depth * frame} byte = ${code(hex(depth * frame))}.`,
            `Stacken växer mot lägre adresser: ${code(hex(start, 8))} − ${code(hex(depth * frame))} = ${code(hex(sp, 8))}.`,
            `${code(`${save}(sp)`)} betyder sp plus ${save}: ${code(hex(sp, 8))} + ${save} = ${code(hex(sp + save, 8))}.`,
            `ra måste sparas eftersom nästa ${code('jal')} skriver över den. Före ${code('ret')} läses den tillbaka och sp ökas med ${frame}.`,
          ],
        };
      },
    },
    {
      id: 'timer', module: 'io', title: 'Räkna ut TOP för en timer',
      idea: 'En timer är en räknare som ökar i jämn takt. Du bestämmer hur långt den ska räkna innan den börjar om. Eftersom den börjar på 0 är det sista talet ett mindre än antalet tick.',
      trap: 'Att sätta TOP till antalet tick. Räkningen börjar på 0, så TOP är ett mindre.',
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
            { id: 'top', label: `${code('TOP')}, decimalt`, kind: 'int', answer: top, traps: [[ticks, 'Det är antalet tick. Räkningen börjar på 0, så TOP är ett mindre.'], ...(prescale > 1 ? [[hz * ms / 1000 - 1, `Du glömde prescalern. Timern räknar bara var ${prescale}:e klockcykel.`]] : [])] },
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
      trap: 'Att nollställa med | eller att glömma ~. En etta i masken rör biten vid ELLER, men skyddar den vid OCH.',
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
      trap: 'Att räkna från vänster till höger utan att ta parentesen först, eller att blanda ihop XOR och ELLER när båda är 1.',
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
      trap: 'Att använda det nya värdet på den ena vippan när du räknar ut den andra. Båda läser de gamla värdena.',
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
      id: 'klockfrekvens', module: 'logik', title: 'Kortaste klockperiod mellan två vippor',
      idea: 'Signalen startar vid en klockflank, går ut ur den första vippan, genom grindarna och måste vara framme en stund före nästa flank. Den långsammaste vägen bestämmer hur snabb klockan får vara.',
      trap: 'Att lägga ihop alla vägar, eller att försöka rädda ett hold-fel med en långsammare klocka. Hold gäller samma flank och beror inte på perioden.',
      make(r) {
        const gate = { AND: r.int(8, 20) * 5, OR: r.int(8, 20) * 5, XOR: r.int(16, 30) * 5 };
        const kinds = Object.keys(gate);
        const clockToQ = r.int(6, 14) * 5;
        const setup = r.int(6, 16) * 5;
        const sum = path => path.reduce((total, name) => total + gate[name], 0);
        /* En ensam XOR kan vara långsammare än tre AND, så sortera efter tid och inte efter antal grindar. */
        const [short, long] = [r.int(0, 1), r.int(3, 4)]
          .map(length => Array.from({ length }, () => r.pick(kinds))).sort((a, b) => sum(a) - sum(b));
        const arrival = clockToQ + sum(short);
        const hold = Math.max(10, arrival + r.pick([-1, 1]) * r.int(1, 5) * 5);
        const period = clockToQ + sum(long) + setup;
        const ok = arrival >= hold;
        return {
          given: { gate, long, short, clockToQ, setup, hold },
          prompt: `<p>Mellan två D-vippor med samma klocka finns två vägar. Bortse från klockskevhet och räkna med att varje grind alltid har samma fördröjning.</p>` +
            table(['Del', 'Tid'], [['Vippa, klocka till Q', `${clockToQ} ps`], ['Setup-tid', `${setup} ps`], ['Hold-tid', `${hold} ps`], ...kinds.map(name => [`${name}-grind`, `${gate[name]} ps`])]) +
            block(`Väg 1:  Q → ${long.join(' → ')} → D\nVäg 2:  Q → ${short.length ? short.join(' → ') + ' → ' : ''}D`),
          fields: [
            { id: 'period', label: 'Kortaste klockperiod, i ps', kind: 'int', answer: period, traps: [
              [clockToQ + sum(long), 'Du glömde setup-tiden. Signalen ska vara framme före flanken.'],
              [sum(long) + setup, 'Du glömde tiden från klockflank till Q.'],
              [sum(long), 'Det är bara grindarna. Lägg till klocka-till-Q och setup.'],
              [period + hold, 'Hold-tiden ingår inte i perioden.'],
              [clockToQ + sum(long) + sum(short) + setup, 'Vägarna är parallella. Bara den längsta räknas.']] },
            { id: 'freq', label: 'Högsta klockfrekvens, i MHz', kind: 'num', answer: 1e6 / period, traps: [[1e3 / period, 'Det är i GHz. Gör om till MHz.']] },
            { id: 'hold', label: 'Är hold-kravet uppfyllt?', kind: 'choice', answer: ok ? 'ja' : 'nej', options: [
              { value: 'ja', label: 'Ja', why: 'Titta på den kortaste vägen. Det nya värdet kommer fram innan hold-tiden är slut.' },
              { value: 'nej', label: 'Nej', why: 'Jämför hold-tiden med klocka-till-Q plus grindarna på den kortaste vägen. Den räcker.' }] },
          ],
          steps: [
            `Längsta vägen är väg 1: ${long.map(name => gate[name]).join(' + ')} = ${sum(long)} ps genom grindarna.`,
            `Perioden måste rymma klocka-till-Q, grindarna och setup: ${clockToQ} + ${sum(long)} + ${setup} = ${period} ps.`,
            `Frekvens är 1 delat med perioden: 1 / (${period} · 10<sup>−12</sup> s) ≈ ${core.significant(1e6 / period)} MHz.`,
            `Hold gäller den kortaste vägen, väg 2: ${clockToQ}${short.length ? ` + ${sum(short)} = ${arrival}` : ''} ps. Kravet är minst ${hold} ps, så det är ${ok ? 'uppfyllt' : 'brutet'}.`,
            'Perioden finns inte med i hold-villkoret. Ett hold-fel rättas med mer fördröjning på den korta vägen, inte med en långsammare klocka.',
          ],
        };
      },
    },
    {
      id: 'pipeline', module: 'processor', title: 'Räkna stall i en pipeline',
      idea: 'En pipeline är ett löpande band: nästa instruktion startar innan den förra är klar. Om en instruktion behöver ett resultat som inte finns än måste bandet vänta. En sådan väntecykel heter stall.',
      trap: 'Att tro att forwarding tar bort alla stall. En laddning som används direkt efter behöver fortfarande ett.',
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
            { id: 'fwd', label: 'Antal stall med full forwarding', kind: 'int', answer: result.forward, traps: [[result.plain, 'Det är antalet utan forwarding.']].filter(() => result.plain !== result.forward) },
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
      id: 'prestanda', module: 'processor', title: 'CPI och exekveringstid',
      idea: 'Tiden för ett program beror på tre saker: hur många instruktioner det kör, hur många klockcykler varje instruktion tar i snitt (CPI) och hur lång en cykel är. En pipeline siktar på CPI 1 och varje väntan läggs ovanpå.',
      trap: 'Att låta alla laddningar och alla hopp kosta. Bara den andel som verkligen väntar ger extra cykler.',
      make(r) {
        const millions = r.pick([20, 50, 100, 200, 400, 500]);
        const ghz = r.pick([0.5, 1, 2, 2.5, 4]);
        const loads = r.pick([20, 25, 30, 35]);
        const used = r.pick([20, 40, 50, 60]);
        const branches = r.pick([10, 15, 20, 25]);
        const taken = r.pick([20, 30, 40, 60]);
        const flush = r.pick([2, 3]);
        const loadCost = loads * used / 1e4;
        const branchCost = branches * taken * flush / 1e4;
        const cpi = 1 + loadCost + branchCost;
        const ms = millions * cpi / ghz;
        const show = n => String(Math.round(n * 1e4) / 1e4).replace('.', ',');
        return {
          given: { millions, ghz, loads, used, branches, taken, flush },
          prompt: `<p>Ett program kör <strong>${millions} miljoner</strong> instruktioner på en pipeline med klockan <strong>${show(ghz)} GHz</strong>. Utan väntan är CPI 1.</p><ul><li>${loads} % av instruktionerna är laddningar. ${used} % av laddningarna följs direkt av en instruktion som använder värdet och ger 1 stall.</li><li>${branches} % är villkorliga hopp. ${taken} % av hoppen förutsägs fel och kostar ${flush} cykler.</li></ul>`,
          fields: [
            { id: 'cpi', label: 'CPI, med minst tre decimaler', kind: 'num', tolerance: 0.002, answer: cpi, traps: [
              [loadCost + branchCost, 'Det är bara de extra cyklerna. Lägg till grundvärdet 1.'],
              [1 + loads / 100 + branchCost, 'Bara den andel av laddningarna vars värde används direkt ger stall.'],
              [1 + loadCost + branches * flush / 100, 'Bara de hopp som förutsägs fel kostar cykler.'],
              [1 + loadCost + branches * taken / 1e4, `Varje felförutsagt hopp kostar ${flush} cykler, inte 1.`],
              [1 + used / 100 + taken * flush / 100, 'Andelarna gäller laddningar och hopp, inte alla instruktioner. Multiplicera med hur vanliga de är.']] },
            { id: 'time', label: 'Exekveringstid, i ms', kind: 'num', answer: ms, traps: [
              [millions / ghz, 'Det är tiden med CPI 1. Multiplicera med ditt CPI.'],
              [millions * cpi * ghz, 'Dela med frekvensen. En snabbare klocka ska ge kortare tid.'],
              [ms / 1000, 'Det är i sekunder. Gör om till millisekunder.']] },
          ],
          steps: [
            `Laddningar: ${show(loads / 100)} · ${show(used / 100)} · 1 = ${show(loadCost)} extra cykler per instruktion.`,
            `Hopp: ${show(branches / 100)} · ${show(taken / 100)} · ${flush} = ${show(branchCost)} extra cykler per instruktion.`,
            `CPI = 1 + ${show(loadCost)} + ${show(branchCost)} = ${show(cpi)}.`,
            `Tid = instruktioner · CPI / frekvens = ${millions} · 10<sup>6</sup> · ${show(cpi)} / (${show(ghz)} · 10<sup>9</sup>) s ≈ ${core.significant(ms)} ms.`,
            'Kontrollera enheten: instruktioner · cykler/instruktion · sekunder/cykel blir sekunder.',
          ],
        };
      },
    },
    {
      id: 'cachefalt', module: 'minne', title: 'Dela upp en adress för cachen',
      idea: 'En cache är ett litet, snabbt förråd. Adressen talar om tre saker: vilken byte i blocket (offset), vilken hylla blocket får ligga på (index) och vilket block det faktiskt är (tagg).',
      trap: 'Att glömma dela med antalet vägar när du räknar set. Fler vägar ger färre set och färre indexbitar.',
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
            { id: 'idxbits', label: 'Antal indexbitar', kind: 'int', answer: idxbits, traps: ways > 1 ? [[idxbits + Math.log2(ways), `Du räknade rader, inte set. Dela också med ${ways} vägar.`]] : [] },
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
      trap: 'Att jämföra adresser i stället för block. Två olika adresser i samma block ger träff.',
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
      trap: 'Att översätta hela adressen. Offset följer med oförändrad, bara sidnumret byts.',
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
      id: 'amat', module: 'minne', title: 'Medelåtkomsttid och cachens påverkan på CPI',
      idea: 'Alla åtkomster betalar tiden för att titta i cachen. De som missar betalar dessutom resan till minnet. Medelvärdet kallas AMAT, average memory access time.',
      trap: 'Att glömma att varje instruktion först hämtas ur instruktionscachen. Data läses bara av laddningar och lagringar, men hämtningen gör alla.',
      make(r) {
        const hit = r.pick([1, 2, 3]);
        const penalty = r.pick([40, 50, 80, 100, 120, 200]);
        const dataMiss = r.pick([3, 4, 5, 6, 8, 10]);
        const codeMiss = r.pick([1, 2]);
        const memory = r.pick([20, 25, 30, 40]);
        const base = r.pick([1, 1.2, 1.5]);
        const amat = hit + dataMiss * penalty / 100;
        const codeCost = codeMiss * penalty / 100;
        const dataCost = memory * dataMiss * penalty / 1e4;
        const cpi = base + codeCost + dataCost;
        return {
          given: { hit, penalty, dataMiss, codeMiss, memory, base },
          prompt: `<p>En processor har skilda cacher för instruktioner och data. En träff i datacachen tar <strong>${hit} ${hit === 1 ? 'cykel' : 'cykler'}</strong>. En miss kostar ytterligare <strong>${penalty} cykler</strong> i båda.</p><ul><li>Missfrekvens för data: ${dataMiss} %</li><li>Missfrekvens för instruktioner: ${codeMiss} %</li><li>${memory} % av instruktionerna läser eller skriver data</li><li>CPI utan cachemissar: ${decimal(base)}</li></ul>`,
          fields: [
            { id: 'amat', label: 'AMAT för datacachen, i cykler', kind: 'dec', answer: amat, traps: [
              [dataMiss * penalty / 100, 'Lägg till träfftiden. Även en miss börjar med att titta i cachen.'],
              [hit * (1 - dataMiss / 100) + dataMiss * penalty / 100, 'Missen kostar ytterligare så många cykler. Träfftiden betalas alltså av alla åtkomster.'],
              [hit + penalty, 'Det är tiden för en enda miss. Vikta med missfrekvensen.']] },
            { id: 'cpi', label: 'CPI med cachemissar', kind: 'dec', answer: cpi, traps: [
              [base + dataCost, 'Instruktionshämtningen saknas. Varje instruktion läses ur instruktionscachen.'],
              [base + codeCost + dataMiss * penalty / 100, `Bara ${memory} % av instruktionerna använder datacachen.`],
              [codeCost + dataCost, 'Lägg till CPI utan missar.'],
              [base + memory * (dataMiss + codeMiss) * penalty / 1e4, 'Instruktionsmissarna gäller alla instruktioner, inte bara de som rör data.']] },
          ],
          steps: [
            `AMAT = träfftid + missfrekvens · misskostnad = ${hit} + ${decimal(dataMiss / 100)} · ${penalty} = ${decimal(amat)} cykler.`,
            `Varje instruktion hämtas en gång: ${decimal(codeMiss / 100)} · ${penalty} = ${decimal(codeCost)} extra cykler per instruktion.`,
            `Datamissar per instruktion: ${decimal(memory / 100)} · ${decimal(dataMiss / 100)} · ${penalty} = ${decimal(dataCost)} extra cykler.`,
            `CPI = ${decimal(base)} + ${decimal(codeCost)} + ${decimal(dataCost)} = ${decimal(cpi)}. Träfftiden ligger redan i CPI utan missar.`,
          ],
        };
      },
    },
    {
      id: 'cacheloop', module: 'minne', title: 'Missar när en loop går genom en array',
      idea: 'En miss hämtar ett helt block, så grannarna följer med gratis. Hur mycket du tjänar på det beror på steget mellan läsningarna. Om allt ligger kvar till nästa varv beror på om arrayen får plats.',
      trap: 'Att räkna block i element i stället för byte, eller att tro att andra varvet alltid träffar. Är arrayen större än cachen kan den ha trängt ut sig själv.',
      make(r) {
        const blockSize = r.pick([16, 32, 64]);
        const cache = blockSize * r.pick([16, 32, 64]);
        const bytes = cache * r.pick([0.5, 1, 2]);
        const count = bytes / 4;
        const stride = r.pick([1, 1, 2, 32]);
        const reads = count / stride;
        const perBlock = Math.max(1, blockSize / 4 / stride);
        const misses = reads / perBlock;
        const rate = 100 * (1 - misses / reads);
        const second = bytes <= cache ? 0 : misses;
        return {
          given: { blockSize, cache, count, stride },
          prompt: `<p>Datacachen är direktmappad, tom från början och rymmer <strong>${cache} byte</strong> med <strong>${blockSize} byte per block</strong>. Arrayen ${code('a')} börjar på en adress som är delbar med ${cache}. En ${code('int')} är 4 byte. Bara läsningarna av ${code('a')} går till minnet.</p>${block(`for (int varv = 0; varv &lt; 2; varv++)\n  for (int i = 0; i &lt; ${count}; i += ${stride})\n    sum += a[i];`)}`,
          fields: [
            { id: 'first', label: 'Antal missar i första varvet', kind: 'int', answer: misses, traps: [
              ...(perBlock > 1 ? [[reads, 'Så många läsningar görs. Flera av dem hamnar i samma block.']] : [[bytes / blockSize, 'Så många block har arrayen, men med det här steget hoppar loopen över en del av dem.']]),
              [count / blockSize, `Du delade med ${blockSize} element. Ett block är ${blockSize} byte, alltså ${blockSize / 4} int.`]] },
            { id: 'rate', label: 'Träffar i första varvet, i procent', kind: 'dec', answer: rate, traps: [[100 - rate, 'Det är missarna. Träffar är resten upp till 100 %.']] },
            { id: 'second', label: 'Antal missar i andra varvet', kind: 'int', answer: second, traps: second ? [[0, `Arrayen är ${bytes} byte men cachen bara ${cache}. Andra halvan har trängt ut den första.`]] : [[misses, 'Hela arrayen får plats, så blocken från första varvet ligger kvar.']] },
          ],
          steps: [
            `Ett block rymmer ${blockSize} / 4 = ${blockSize / 4} int. Loopen tar vart${stride === 1 ? ' och ett' : stride === 2 ? 'annat' : ` ${stride}:e`} element, så ${perBlock === 1 ? 'varje läsning hamnar i ett nytt block' : `${perBlock} läsningar hamnar i samma block`}.`,
            `Första varvet gör ${count}${stride === 1 ? '' : ` / ${stride} = ${reads}`} läsningar. ${perBlock === 1 ? `Alla missar: ${misses} missar` : `Den första i varje block missar: ${reads} / ${perBlock} = ${misses} missar`}.`,
            `Träffar: ${reads} − ${misses} = ${reads - misses} av ${reads}, alltså ${decimal(rate)} %.`,
            second
              ? `Arrayen är ${count} · 4 = ${bytes} byte, dubbelt så stor som cachen. Element som ligger ${cache} byte isär delar rad, och det senaste tränger ut det tidigare. När andra varvet börjar ligger bara senare block kvar, så varje block missar igen: ${second}.`
              : `Arrayen är ${count} · 4 = ${bytes} byte och får plats i cachen. Inga block trängs ut, så andra varvet har 0 missar.`,
          ],
        };
      },
    },
    {
      id: 'amdahl', module: 'parallell', title: 'Amdahls lag',
      idea: 'Fler kärnor hjälper bara den del av arbetet som går att dela upp. Resten tar lika lång tid som förut och blir till slut det som bestämmer hela tiden.',
      trap: 'Att dela hela tiden med antalet kärnor. Den seriella delen tar lika lång tid som förut.',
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
            { id: 'time', label: `Tid på ${cores} kärnor, i sekunder`, kind: 'dec', answer: time, traps: [[total / cores, 'Du delade hela tiden. Den seriella delen blir inte kortare.'], [parallel / cores, 'Lägg till den seriella delen också.']] },
            { id: 'speedup', label: 'Speedup', kind: 'dec', answer: total / time, traps: [[time / total, 'Du delade åt fel håll. Speedup är gammal tid delat med ny tid.']] },
            { id: 'max', label: 'Högsta möjliga speedup med obegränsat antal kärnor', kind: 'dec', answer: total / serial, traps: [[cores, 'Antalet kärnor är inte gränsen här. Med obegränsat många återstår den seriella delen.'], [total / parallel, 'Du delade med den parallella delen. Det är den seriella som blir kvar.']] },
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

  return { ...core.collection(types), encode, pipeline, cacheTrace };
});
