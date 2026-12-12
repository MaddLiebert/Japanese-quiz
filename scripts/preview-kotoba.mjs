// Preview halaman 語彙 seperti yang dirender: furigana + arti dua bahasa.
import { readFileSync } from 'node:fs';
import { alignReading } from '../src/features/kurikulum/kotobaFurigana.js';

const cur = JSON.parse(readFileSync('src/data/curriculum.json', 'utf8'));
const bab = process.argv[2] ? Number(process.argv[2]) : 1;
const ch = cur.chapters[bab - 1];

console.log(`\n${'═'.repeat(72)}`);
console.log(`BAB ${bab} — 語彙 (${ch.kotoba.length} kata)`);
console.log(`judul: ${ch.title} | ID: ${ch.title_id} | EN: ${ch.title_en}`);
console.log('═'.repeat(72));

for (const w of ch.kotoba) {
  const parts = w.k ? alignReading(w.k, w.w) : null;
  const jp = parts ? parts.map((p) => (p.r ? `${p.t}(${p.r})` : p.t)).join('') : (w.k || w.w);
  const tanda = w.k && !parts ? '  ← tanpa furigana (beda kata)' : '';
  console.log(`  ${jp.padEnd(20)} ${w.k ? `[${w.w}]`.padEnd(14) : ''.padEnd(14)}${tanda}`);
  console.log(`  ${''.padEnd(20)} ID: ${w.m}`);
  console.log(`  ${''.padEnd(20)} EN: ${w.en}`);
}
