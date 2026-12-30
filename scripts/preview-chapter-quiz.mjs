// Cek cepat kualitas bank soal kuis bab (bukan test formal).
import { readFileSync } from 'node:fs';
import { buildChapterQuizPool, pickChapterQuiz } from '../src/features/kurikulum/chapterQuiz.js';
import { targetPatterns } from '../src/features/kurikulum/targetPatterns.js';

const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const cur = read('src/data/curriculum.json');
const grammar = read('src/data/grammar.json');
const meanings = read('src/data/curriculumMeanings.json');
const gn = read('src/data/grammarNotes.json');
const be = read('src/data/bunpouExtra.json');
const grammarById = new Map(grammar.map((g) => [g.id, g]));

const lookup = (note) => {
  const [kind, id] = note.split(':');
  return (kind === 'x' ? be : gn)[id] || null;
};

const notes = {};
for (const ch of cur.chapters) {
  for (const b of ch.bunpou) {
    if (!b.note || notes[b.note]) continue;
    const n = lookup(b.note);
    if (!n) continue;
    notes[b.note] = { ...n, patterns: targetPatterns(b.note, { grammarById }) };
  }
}
const seenF = new Set();
const globalFormulas = [];
for (const [k, n] of Object.entries(notes)) {
  if (!n.pola || seenF.has(n.pola)) continue;
  seenF.add(n.pola);
  globalFormulas.push({ id: k, text: n.pola, textEn: n.pola_en || n.pola });
}

const lcg = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

let totalMin = 999;
for (const ch of cur.chapters) {
  const ctx = { notes, globalFormulas, meanings: meanings[String(ch.chapter)] || {}, rng: lcg(7) };
  const pool = buildChapterQuizPool(ch, ctx);
  const session = pickChapterQuiz(pool, { rng: lcg(11) });
  const counts = {
    bunpou: pool.bunpou.length, reibun: pool.reibun.length,
    kaiwa: pool.kaiwa.length, kotoba: pool.kotoba.length,
  };
  totalMin = Math.min(totalMin, session.length);
  console.log(
    `bab ${String(ch.chapter).padStart(2)}: pool ${String(session.length).padStart(2)} ` +
    `(文型 ${counts.bunpou}/${(ch.bunpou || []).length}, 例文 ${counts.reibun}/${ch.reibun.length}, ` +
    `会話 ${counts.kaiwa}/${ch.conversation.lines.length}, 語彙 ${counts.kotoba}/${ch.kotoba.length})`,
  );
  // sanity: tiap soal punya 4 opsi unik + jawaban benar
  for (const q of session) {
    const ids = new Set(q.options.map((o) => o.id));
    const texts = new Set(q.options.map((o) => o.text.trim().toLowerCase()));
    if (ids.size !== 4 || texts.size !== 4) throw new Error(`${q.id}: opsi tidak unik`);
    if (!q.options.some((o) => o.id === q.correctId)) throw new Error(`${q.id}: jawaban hilang`);
  }
}
console.log(`\nsesi terpendek: ${totalMin} soal`);
