import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  SINGLE_PARTICLES,
  isInsideWord,
  buildPatternRegex,
  targetPatterns,
  chapterPatterns,
} from "./targetPatterns.js";

// Guard pola target — memastikan garis bawah HANYA kena partikel/pola yang
// benar-benar dipelajari di bab itu, bukan sembarang kemunculan karakter.
//
// Tiga bug nyata yang pernah lolos dan sekarang dikunci:
//   お【は】よう ございます   → は di tengah kata, bukan partikel
//   こ【の】 本               → の di この, bukan partikel
//   待って ください (tidak ditandai) → pola berspasi tidak cocok

const ROOT = process.cwd();
const cur = JSON.parse(readFileSync(join(ROOT, 'src/data/curriculum.json'), 'utf8'));
const grammar = JSON.parse(readFileSync(join(ROOT, 'src/data/grammar.json'), 'utf8'));
const grammarById = new Map(grammar.map((g) => [g.id, g]));

test('は di dalam おはよう TIDAK dianggap partikel', () => {
  const text = 'おはよう ございます。';
  const i = text.indexOf('は');
  assert.equal(isInsideWord(text, i, 'は'), true);
});

test('は di dalam こんにちは / こんばんは TIDAK dianggap partikel', () => {
  for (const w of ['こんにちは。', 'こんばんは。']) {
    const i = w.indexOf('は');
    assert.equal(isInsideWord(w, i, 'は'), true, `${w} gagal`);
  }
});

test('の di dalam この TIDAK dianggap partikel', () => {
  const text = 'この 本は わたしのです。';
  assert.equal(isInsideWord(text, 1, 'の'), true);
});

test('は sebagai partikel asli TETAP dikenali', () => {
  const text = 'わたしは マイクです。';
  const i = text.indexOf('は');
  assert.equal(isInsideWord(text, i, 'は'), false);
});

test('pola berspasi cocok: てください ↔ て ください', () => {
  const re = buildPatternRegex(['てください']);
  assert.ok(re, 'regex gagal dibuat');
  const m = 'ちょっと 待って ください。'.match(re);
  assert.ok(m, 'pola て ください tidak cocok');
});

test('pola tanpa spasi juga cocok', () => {
  const re = buildPatternRegex(['てください']);
  const m = '待ってください。'.match(re);
  assert.ok(m, 'pola てください tidak cocok');
});

test('partikel tunggal butuh batas kata', () => {
  const re = buildPatternRegex(['は']);
  // harus cocok sebagai partikel di kalimat biasa
  assert.ok('わたしは がくせいです。'.match(re), 'は sebagai partikel harus cocok');
  // おはよう: regex TIDAK cocok karena は diikuti よ (bukan batas kata).
  // Ini pertahanan lapis pertama; isInsideWord adalah lapis kedua.
  assert.equal('おはよう ございます。'.match(re), null, 'は di おはよう tidak boleh cocok');
});

test('setiap bab punya pola target yang masuk akal', () => {
  const bad = [];
  for (const c of cur.chapters) {
    // lewati bab yang memang tidak punya partikel tetap (20, 22)
    if ([20, 22].includes(c.chapter)) continue;
    const pats = chapterPatterns(c, { grammarById });
    if (!pats.length) bad.push(`bab ${c.chapter}: tidak ada pola target`);
  }
  assert.deepEqual(bad, []);
});

test('targetPatterns membaca .char dari grammar.json', () => {
  const got = targetPatterns('g:g_wa_topic', { grammarById });
  assert.deepEqual(got, ['は']);
  const yori = targetPatterns('g:g_yori_than', { grammarById });
  assert.deepEqual(yori, ['より']);
});

test('targetPatterns memakai EXTRA_CHAR untuk bab 3/20/22/25', () => {
  assert.deepEqual(targetPatterns('x:g_tara'), ['たら']);
  assert.deepEqual(targetPatterns('x:g_temo'), ['ても']);
  assert.deepEqual(targetPatterns('x:g_futsuu_kei'), []);
});

test('SINGLE_PARTICLES hanya berisi partikel Jepang asli', () => {
  const allowed = new Set(['は', 'が', 'を', 'に', 'で', 'と', 'も', 'の', 'や', 'へ', 'か', 'ね', 'よ']);
  for (const p of SINGLE_PARTICLES) {
    assert.ok(allowed.has(p), `"${p}" bukan partikel tunggal yang diharapkan`);
  }
});
