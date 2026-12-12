// Simulasi hasil render untuk verifikasi manual (mata).
// Logika pola disalin dari targetPatterns.js karena modul itu meng-import JSON
// (tidak bisa dibaca Node murni). Test otomatis tetap menguji modul aslinya.
import { readFileSync } from 'node:fs';
import { annotate } from '../src/features/kurikulum/furiganaText.js';

const dict = JSON.parse(readFileSync('src/data/readingDict.json', 'utf8'));
const cur = JSON.parse(readFileSync('src/data/curriculum.json', 'utf8'));
const grammar = JSON.parse(readFileSync('src/data/grammar.json', 'utf8'));
const gById = new Map(grammar.map((g) => [g.id, g]));

const EXTRA = {
  g_koko_soko_asoko: ['ここ', 'そこ', 'あそこ', 'どこ', 'こちら', 'そちら', 'あちら', 'どちら'],
  g_futsuu_kei: [],
  g_meishi_shuushoku: [],
  g_tara: ['たら'],
  g_temo: ['ても'],
};

const SINGLE = new Set(['は', 'が', 'を', 'に', 'で', 'と', 'も', 'の', 'や', 'へ', 'か', 'ね', 'よ']);

const NOT_PARTICLE = [
  'おはよう', 'こんばんは', 'こんにちは', 'おやすみなさい', 'さようなら',
  'はじめまして', 'はやく', 'はなし', 'はし', 'はい', 'はる',
  'ばん', 'ばんごう', 'ばんごはん', 'かばん', 'しんぶん', 'たいへん', 'じかん',
  'ともだち', 'あなた', 'みなさん', 'せんせい', 'がくせい',
  'でんわ', 'でんしゃ', 'でぐち', 'でした', 'では',
  'とても', 'ところ', 'こと', 'おなか', 'なか', 'わたし', 'どなた', 'かた',
  'この', 'その', 'あの', 'どの', 'こんな', 'そんな', 'あんな', 'どんな',
  'もの', 'ので', 'のに', 'のは',
];

function isInsideWord(text, index, particle) {
  const before = text.slice(Math.max(0, index - 8), index);
  for (const w of NOT_PARTICLE) {
    if (!w.endsWith(particle)) continue;
    const stem = w.slice(0, w.length - particle.length);
    if (stem && before.endsWith(stem)) return true;
    if (!stem && before.endsWith(w)) return true;
  }
  return false;
}

function targets(note) {
  if (!note) return [];
  const [k, id] = note.split(':');
  if (k === 'x') return EXTRA[id] || [];
  const g = gById.get(id);
  if (g?.char) return String(g.char).split(/[、,／/]/).map((s) => s.trim()).filter(Boolean);
  return [];
}

function chapterPatterns(ch) {
  const s = new Set();
  for (const b of ch.bunpou) for (const p of targets(b.note)) s.add(p);
  return [...s].filter(Boolean).sort((a, b) => b.length - a.length);
}

const L = '(?<=^|[\\s　、。「」（）\\]\\[]|[\\u3040-\\u30ff\\u4e00-\\u9faf々])';
const R = '(?=$|[\\s　、。「」（）\\]\\[。、！？])';

function buildRegex(patterns) {
  const parts = [];
  for (const p of patterns) {
    const esc = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (SINGLE.has(p)) parts.push(`${L}${esc}${R}`);
    else parts.push(esc.split('').join('\\s*'));
  }
  if (!parts.length) return null;
  return new RegExp(`(${parts.join('|')})`, 'g');
}

const furi = (t) => annotate(t, dict).map((s) => (s.r ? `${s.t}(${s.r})` : s.t)).join('');

function render(text, patterns) {
  const re = buildRegex(patterns);
  if (!re) return furi(text);
  const out = [];
  let last = 0;
  let m;
  re.lastIndex = 0;
  while ((m = re.exec(text)) !== null) {
    const hit = m[0];
    if (SINGLE.has(hit) && isInsideWord(text, m.index, hit)) continue;
    if (m.index > last) out.push(furi(text.slice(last, m.index)));
    out.push(`【${hit}】`);
    last = m.index + hit.length;
    if (hit.length === 0) re.lastIndex += 1;
  }
  if (last < text.length) out.push(furi(text.slice(last)));
  return out.join('');
}

for (const n of [1, 2, 12, 14, 25]) {
  const ch = cur.chapters[n - 1];
  const pats = chapterPatterns(ch);
  console.log(`\n════════ BAB ${n}: ${ch.title} ════════`);
  console.log('pola target:', pats.length ? pats.join('  ') : '(tidak ada)');

  console.log('--- 文型 ---');
  for (const b of ch.bunpou) console.log('  ' + render(b.text, targets(b.note)));

  console.log('--- 例文 (2) ---');
  for (const r of ch.reibun.slice(0, 2)) console.log('  ' + render(r.text, pats));

  console.log('--- 会話 (3) ---');
  for (const l of ch.conversation.lines.slice(0, 3)) console.log(`  ${l.speaker}: ` + render(l.text, pats));
}
