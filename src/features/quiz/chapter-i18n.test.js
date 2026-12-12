import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Guard i18n judul bab.
//
// Dulu file ini menguji `mondai-chapters.json`. File itu sudah dihapus karena
// merupakan kurikulum KEDUA yang tidak sinkron dengan buku MNN (judul generik,
// objectives template, 50 audio mati). Sekarang sumbernya `curriculum.json`,
// jadi test dipindah ke sana — yang diuji tetap sama: kelengkapan versi Inggris.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const CHAPTERS = JSON.parse(readFileSync(join(ROOT, 'src/data/curriculum.json'), 'utf8')).chapters;

test('setiap bab punya title_en', () => {
  const missing = CHAPTERS.filter((c) => !c.title_en?.trim()).map((c) => c.chapter);
  assert.deepEqual(missing, [], `bab tanpa title_en: ${missing.join(', ')}`);
});

test('setiap bab punya title_id (Indonesia)', () => {
  const missing = CHAPTERS.filter((c) => !c.title_id?.trim()).map((c) => c.chapter);
  assert.deepEqual(missing, [], `bab tanpa title_id: ${missing.join(', ')}`);
});

test('title_en dan title_id tidak sama (benar-benar diterjemahkan)', () => {
  // kalau sama, kemungkinan lupa menerjemahkan dan cuma menyalin
  const same = CHAPTERS.filter((c) => c.title_en === c.title_id).map((c) => c.chapter);
  assert.deepEqual(same, [], `title_en sama dengan title_id: ${same.join(', ')}`);
});

test('title_en tidak mengandung kata Indonesia', () => {
  const KATA_ID = /\b(kata|benda|klausa|kalimat|bentuk|sifat|kerja|perkenalan|keberadaan|perbandingan)\b/i;
  const bad = CHAPTERS.filter((c) => KATA_ID.test(c.title_en)).map((c) => `${c.chapter}: ${c.title_en}`);
  assert.deepEqual(bad, []);
});

test('semua 25 bab punya judul lengkap', () => {
  assert.equal(CHAPTERS.length, 25);
  const lengkap = CHAPTERS.filter((c) => c.title && c.title_id && c.title_en).length;
  assert.equal(lengkap, 25);
});
