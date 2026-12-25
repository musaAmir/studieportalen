/* Gemensam grund för kursernas övningsgeneratorer. Ren logik utan DOM, så att den kan testas i Node.
   Samma typ och samma frö (seed) ger alltid samma uppgift. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DrillCore = api;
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
  const decimal = n => String(Math.round(n * 100) / 100).replace('.', ',');

  /* Tal med ett visst antal gällande siffror. Mycket stora och små tal får tiopotens. */
  function significant(n, digits = 4) {
    if (n === 0) return '0';
    const size = Math.floor(Math.log10(Math.abs(n)));
    if (size >= 6 || size < -3) {
      const [mantissa, exponent] = n.toExponential(digits - 1).split('e');
      return `${String(Number(mantissa)).replace('.', ',')}·10^${Number(exponent)}`.replace(/-/g, '−');
    }
    return minus(String(Number(n.toPrecision(digits)))).replace('.', ',');
  }

  /* ---------- Rättning ---------- */
  const TOLERANCE = 0.015;

  function parse(kind, raw) {
    const text = String(raw ?? '').replace(/[\s\u00a0_]/g, '').replace(/[−–]/g, '-').toLowerCase();
    if (kind === 'bin') return /^(0b)?[01]+$/.test(text) ? parseInt(text.replace(/^0b/, ''), 2) : NaN;
    if (kind === 'hex') return /^(0x)?[0-9a-f]+$/.test(text) ? parseInt(text.replace(/^0x/, ''), 16) : NaN;
    if (kind === 'dec') return /^-?\d+([.,]\d+)?$/.test(text) ? Number(text.replace(',', '.')) : NaN;
    if (kind === 'num') {
      const parts = text.match(/^(-?\d+(?:[.,]\d+)?)(?:(?:e|[·*x×]10\^?)([+-]?\d+))?$/);
      return parts ? Number(`${parts[1].replace(',', '.')}e${parts[2] ?? 0}`) : NaN;
    }
    if (/^0x[0-9a-f]+$/.test(text)) return parseInt(text.slice(2), 16);
    if (/^0b[01]+$/.test(text)) return parseInt(text.slice(2), 2);
    return /^-?\d+$/.test(text) ? Number(text) : NaN;
  }

  /* 'num' är mätvärden och rättas med relativ tolerans. 'dec' är exakta decimaltal med två decimaler. */
  function matches(field, value, answer) {
    if (field.kind === 'dec') return Math.abs(value - answer) <= 0.0051;
    if (field.kind === 'num') return Math.abs(value - answer) <= Math.abs(answer) * (field.tolerance ?? TOLERANCE);
    return value === answer;
  }

  function check(field, raw) {
    if (field.kind === 'choice') return raw === field.answer;
    return matches(field, parse(field.kind, raw), field.answer);
  }

  /* Förklaringen till ett fel som uppgiften känner igen, annars null. */
  function diagnose(field, raw) {
    if (check(field, raw)) return null;
    if (field.kind === 'choice') return field.options.find(option => option.value === raw)?.why ?? null;
    const value = parse(field.kind, raw);
    return field.traps?.find(([answer]) => matches(field, value, answer))?.[1] ?? null;
  }

  function format(field) {
    if (field.kind === 'choice') return field.answer;
    if (field.kind === 'hex') return hex(field.answer, field.digits);
    if (field.kind === 'bin') return bin(field.answer, field.digits);
    if (field.kind === 'dec') return decimal(field.answer);
    if (field.kind === 'num') return significant(field.answer, field.tolerance < 0.005 ? 6 : 4);
    return minus(field.answer);
  }

  /* ---------- Uppgiftssamling ---------- */
  function collection(types) {
    /* Ett känt felsvar får aldrig råka bli rätt. Dra i så fall nya tal ur samma följd. */
    const collides = exercise => exercise.fields.some(field =>
      field.traps?.some(([wrong]) => matches(field, wrong, field.answer)));

    function create(id, seed) {
      const type = types.find(item => item.id === id);
      if (!type) throw new Error('Okänd uppgiftstyp: ' + id);
      const random = generator(seed);
      const { make, ...about } = type;
      for (let tries = 0; tries < 200; tries++) {
        const exercise = make(random);
        if (!collides(exercise)) return { type: id, seed, ...about, ...exercise };
      }
      throw new Error(`Uppgiftstypen ${id} har ett felsvar som alltid är rätt`);
    }

    /* Blandad övning: slumpa bland de typer som har minst antal rätt på första försöket. */
    function pickMixed(stats, seed, last) {
      const solved = id => stats?.[id]?.ratt || 0;
      const candidates = types.map(type => type.id).filter(id => id !== last);
      const least = Math.min(...candidates.map(solved));
      return generator(seed).pick(candidates.filter(id => solved(id) === least));
    }

    /* Antal försök och rätt per typ. Skadade eller omöjliga värden räknas som noll. */
    function results(saved) {
      return Object.fromEntries(types.map(({ id }) => {
        const { forsok, ratt } = saved?.[id] ?? {};
        const valid = Number.isInteger(forsok) && Number.isInteger(ratt) && ratt >= 0 && ratt <= forsok;
        return [id, valid ? { forsok, ratt } : { forsok: 0, ratt: 0 }];
      }));
    }

    return { types: types.map(({ make, ...about }) => about), create, pickMixed, results, check, diagnose, format };
  }

  return { generator, hex, bin, minus, decimal, significant, check, diagnose, format, collection };
});
