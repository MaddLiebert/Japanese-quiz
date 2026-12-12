import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  strokeHex, strokeDataPath, isWritable, writingGroups,
  writeXpFor,
} from './writing.js';

// Modul writing.js sengaja TIDAK import JSON (biar aman di node & Vite sekaligus);
// test memuat dataset sendiri lalu meneruskannya sebagai parameter.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const readJSON = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const DATA = {
  hiragana: readJSON('src/data/hiragana.json'),
  katakana: readJSON('src/data/katakana.json'),
  kanji: readJSON('src/data/kanji.json'),
};

test('strokeHex: 5 digit hex dari code point', () => {
  assert.equal(strokeHex('あ'), '03042');
  assert.equal(strokeHex('一'), '04e00');
  assert.equal(strokeHex('ん'), '03093');
  assert.equal(strokeHex('駅'), '099c5');
});

test('strokeHex: karakter >1 code point / kosong → null', () => {
  assert.equal(strokeHex('きゃ'), null);
  assert.equal(strokeHex(''), null);
  assert.equal(strokeHex(null), null);
});

test('strokeDataPath: path public absolut', () => {
  assert.equal(strokeDataPath('あ'), '/strokes/03042.json');
  assert.equal(strokeDataPath('一'), '/strokes/04e00.json');
  assert.equal(strokeDataPath('きゃ'), null);
});

test('isWritable: hanya karakter 1 code point', () => {
  assert.equal(isWritable({ char: 'あ' }), true);
  assert.equal(isWritable({ char: 'ア' }), true);
  assert.equal(isWritable({ char: '一' }), true);
  assert.equal(isWritable({ char: 'きゃ' }), false);
  assert.equal(isWritable(null), false);
});

test('writeXpFor: XP naik per level, kana < kanji (per karakter, bukan per goresan)', () => {
  // trace (level 1)
  assert.equal(writeXpFor({ type: 'seion' }, 'trace'), 10);
  assert.equal(writeXpFor({ type: 'dakuon' }, 'trace'), 10);
  assert.equal(writeXpFor({ type: 'kanji' }, 'trace'), 15);
  // memory (level 2)
  assert.equal(writeXpFor({ type: 'seion' }, 'memory'), 15);
  assert.equal(writeXpFor({ type: 'kanji' }, 'memory'), 20);
  // blind (level 3)
  assert.equal(writeXpFor({ type: 'seion' }, 'blind'), 25);
  assert.equal(writeXpFor({ type: 'kanji' }, 'blind'), 35);
  // tiap level kanji > kana
  for (const lv of ['trace', 'memory', 'blind']) {
    assert.ok(writeXpFor({ type: 'kanji' }, lv) > writeXpFor({ type: 'seion' }, lv), lv);
  }
});

test('writeXpFor: level default & level tak dikenal → trace (aman)', () => {
  assert.equal(writeXpFor({ type: 'seion' }), 10);
  assert.equal(writeXpFor({ type: 'kanji' }), 15);
  assert.equal(writeXpFor({ type: 'kanji' }, 'zzz'), 15);
  assert.equal(writeXpFor(null), 10);
});

test('writingGroups: memisah script & hanya 1 code point, urut row/category', () => {
  const groups = writingGroups(DATA);
  const keys = groups.map((g) => g.key);
  // Jumlah grup dihitung dari data: tiap `row` yang punya karakter bisa ditulis.
  // (v3.0 menambah dakuon/handakuon katakana → row katakana 11 → 16.)
  const rowsOf = (data) => new Set(data.filter(isWritable).map((d) => d.row)).size;
  const catsOf = (data) => new Set(data.filter(isWritable).map((d) => d.category)).size;
  assert.equal(groups.length, rowsOf(DATA.hiragana) + rowsOf(DATA.katakana) + catsOf(DATA.kanji));
  assert.ok(keys.includes('hiragana:a'));
  assert.ok(keys.includes('katakana:a'));
  assert.ok(keys.includes('kanji:NumbersKanji'));

  const hiraA = groups.find((g) => g.key === 'hiragana:a');
  assert.deepEqual(hiraA.items.map((i) => i.char), ['あ', 'い', 'う', 'え', 'お']);

  const kanjiNums = groups.find((g) => g.key === 'kanji:NumbersKanji');
  assert.ok(kanjiNums.items.length > 0);
  for (const it of kanjiNums.items) assert.equal(it.type, 'kanji');

  // Tidak ada item yoon yang ikut (2 code point)
  for (const g of groups) for (const it of g.items) assert.equal([...it.char].length, 1);
});

test('writingGroups: setiap item punya strokePath valid', () => {
  for (const g of writingGroups(DATA)) {
    for (const it of g.items) {
      assert.match(it.strokePath, /^\/strokes\/[0-9a-f]{5}\.json$/);
    }
  }
});

test('writingGroups: total item = semua karakter yang punya data goresan', () => {
  const total = writingGroups(DATA).reduce((n, g) => n + g.items.length, 0);
  // Dihitung dari data, bukan angka mati: katakana bertambah 46 → 130 di v3.0
  // dan ヴ tidak punya goresan (noStroke), jadi jumlahnya ikut berubah.
  const expected = DATA.hiragana.filter(isWritable).length
    + DATA.katakana.filter(isWritable).length
    + DATA.kanji.filter(isWritable).length;
  assert.equal(total, expected);
});

test('writingGroups: argumen kosong → [] (aman, tidak melempar)', () => {
  assert.deepEqual(writingGroups(), []);
  assert.deepEqual(writingGroups({}), []);
});
