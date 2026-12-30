// Audit: untuk tiap 文型 buku, cari note (penjelasan pola) yang polanya
// BENAR-BENAR muncul di kalimat 文型 itu. Dipakai untuk membetulkan
// BUNPOU_NOTE_MAP di scripts/build-curriculum.mjs.
import { readFileSync } from 'node:fs';
import { findPattern, cleanPrompt } from '../src/features/kurikulum/chapterQuiz.js';
import { targetPatterns } from '../src/features/kurikulum/targetPatterns.js';

const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const cur = read('src/data/curriculum.json');
const grammar = read('src/data/grammar.json');
const gn = read('src/data/grammarNotes.json');
const be = read('src/data/bunpouExtra.json');
const gby = new Map(grammar.map((g) => [g.id, g]));

const notes = {};
for (const [k, v] of Object.entries(gn)) {
  if (k.startsWith('_')) continue;
  notes['g:' + k] = { pola: v.pola || '', patterns: targetPatterns('g:' + k, { grammarById: gby }) };
}
for (const [k, v] of Object.entries(be)) {
  if (k.startsWith('_')) continue;
  notes['x:' + k] = { pola: v.pola || '', patterns: targetPatterns('x:' + k, { grammarById: gby }) };
}

const only = process.argv[2] ? Number(process.argv[2]) : null;
for (const ch of cur.chapters) {
  if (only && ch.chapter !== only) continue;
  console.log(`\n===== BAB ${ch.chapter} — ${ch.title} =====`);
  for (const b of ch.bunpou) {
    if (b.source !== 'buku') continue;
    const prompt = cleanPrompt(b.text);
    const hits = [];
    for (const [key, n] of Object.entries(notes)) {
      const hit = n.patterns.map((p) => ({ p, m: findPattern(prompt, p) })).find((x) => x.m);
      if (hit) hits.push(`${key} [${hit.p}]`);
    }
    console.log(`\n  ${b.no}. ${b.text}`);
    console.log(`     now : ${b.note}`);
    console.log(`     hits: ${hits.length ? hits.join(' | ') : '(tidak ada pola yang cocok)'}`);
  }
}
