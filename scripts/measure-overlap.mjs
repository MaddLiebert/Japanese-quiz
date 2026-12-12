// Ukur overlap per tipe soal, plus kontribusinya ke total overlap.
// Dipakai untuk memutuskan tipe mana yang perlu ditambah soalnya.
import { buildExam } from '../src/features/n5exam/n5exam.js';
import { readFileSync } from 'node:fs';

const bank = JSON.parse(readFileSync('src/data/n5-exam.json', 'utf8'));
const DS = {
  grammar: JSON.parse(readFileSync('src/data/grammar.json', 'utf8')),
  mondai: JSON.parse(readFileSync('src/data/mondai.json', 'utf8')),
  kanji: JSON.parse(readFileSync('src/data/kanji.json', 'utf8')),
  kotoba: JSON.parse(readFileSync('src/data/kotoba.json', 'utf8')),
};
const flat = (ex) => ex.flatMap((s) => s.items);
const N = 300;

const perType = new Map();
let totalSlots = 0;
let totalOverlap = 0;

for (let i = 0; i < N; i += 1) {
  const a = flat(buildExam(bank, DS));
  const b = flat(buildExam(bank, DS));
  const setB = new Set(b.map((q) => q.id));
  for (const q of a) {
    const t = String(q.mondai ?? q._slot ?? '?');
    if (!perType.has(t)) perType.set(t, { slots: 0, overlap: 0, pool: 0 });
    const rec = perType.get(t);
    rec.slots += 1;
    totalSlots += 1;
    if (setB.has(q.id)) {
      rec.overlap += 1;
      totalOverlap += 1;
    }
  }
}

console.log(`TOTAL overlap: ${((totalOverlap / totalSlots) * 100).toFixed(1)}%  dari ${totalSlots / N} slot/ujian\n`);
console.log('tipe                 slot/ujian  overlap%  kontribusi%  pool');
const rows = [...perType.entries()]
  .map(([t, r]) => ({
    t,
    slots: r.slots / N,
    rate: (r.overlap / r.slots) * 100,
    contrib: (r.overlap / totalSlots) * 100,
  }))
  .sort((x, y) => y.contrib - x.contrib);

const poolOf = (t) => {
  if (bank[t]) return bank[t].length;
  if (t === 'grammar_form') return DS.grammar.length;
  return '-';
};

for (const r of rows) {
  console.log(
    `${r.t.padEnd(20)} ${r.slots.toFixed(1).padStart(8)}  ${r.rate.toFixed(1).padStart(7)}%  ${r.contrib.toFixed(1).padStart(9)}%  ${String(poolOf(r.t)).padStart(5)}`,
  );
}
