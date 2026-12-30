import { readFileSync } from 'node:fs';
import { buildBunpouQuestions } from '../src/features/kurikulum/chapterQuiz.js';
import { targetPatterns } from '../src/features/kurikulum/targetPatterns.js';

const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const cur = read('src/data/curriculum.json');
const grammar = read('src/data/grammar.json');
const gn = read('src/data/grammarNotes.json');
const be = read('src/data/bunpouExtra.json');
const gmap = new Map(grammar.map((g) => [g.id, g]));
const lookup = (n) => { const [k, id] = n.split(':'); return (k === 'x' ? be : gn)[id] || null; };

const ch = cur.chapters.find((c) => c.chapter === Number(process.argv[2] || 24));
const notes = {};
for (const b of ch.bunpou) {
  if (notes[b.note]) continue;
  const n = lookup(b.note);
  if (n) notes[b.note] = { ...n, patterns: targetPatterns(b.note, { grammarById: gmap }) };
}
const qs = buildBunpouQuestions(ch, { notes, globalFormulas: [] });
for (const q of qs) {
  console.log(`\n${q.id}  「${q.prompt}」  highlight=${q.highlight}`);
  console.log('  correct:', q.options.find((o) => o.id === q.correctId).text);
  console.log('  opts   :', q.options.map((o) => o.text).join(' | '));
}
