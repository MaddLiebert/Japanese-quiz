// ─────────────────────────────────────────────────────────────────────────────
// Guard data katakana v3.0 (poin 2: katakana lanjutan).
//
// Latar: sebelum v3.0, katakana.json hanya berisi 46 item yang SEMUA type
// "seion". Tab Dakuon / Handakuon / Yoon sudah tampil di UI sejak lama, tapi
// kalau diklik hasilnya 0 item — halaman kosong tanpa pesan. Itu bukan fitur
// yang belum jadi, itu lubang yang kelihatan rusak.
//
// Uji ini mengunci tiga hal yang mudah rusak lagi tanpa ketahuan:
//   1. jumlah & kelengkapan tiap kelompok (5 type, 130 item)
//   2. tidak ada id/char kembar, tidak ada romaji kosong
//   3. ッ (sokuon) & ー (chōon) TIDAK ikut ke sini — kalau ikut, kuis romaji
//      akan menghasilkan soal "ッ = ?" yang tidak punya jawaban benar
// ─────────────────────────────────────────────────────────────────────────────
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const KATAKANA = JSON.parse(readFileSync(join(here, '..', '..', 'data', 'katakana.json'), 'utf8'));
const SPECIAL = JSON.parse(readFileSync(join(here, '..', '..', 'data', 'katakanaSpecial.json'), 'utf8'));

const EXPECTED = { seion: 46, dakuon: 20, handakuon: 5, yoon: 33, modern: 26 };

test('katakana: 130 item dengan 5 kelompok lengkap', () => {
  assert.equal(KATAKANA.length, 130, 'jumlah item katakana harus 130');
  const counts = {};
  for (const it of KATAKANA) counts[it.type] = (counts[it.type] || 0) + 1;
  assert.deepEqual(counts, EXPECTED);
});

test('katakana: tidak ada id atau char kembar', () => {
  const ids = KATAKANA.map((x) => x.id);
  const chars = KATAKANA.map((x) => x.char);
  assert.equal(new Set(ids).size, ids.length, `id kembar: ${ids.filter((v, i) => ids.indexOf(v) !== i).join(', ')}`);
  assert.equal(new Set(chars).size, chars.length, `char kembar: ${chars.filter((v, i) => chars.indexOf(v) !== i).join(', ')}`);
});

test('katakana: tiap item punya field wajib & script benar', () => {
  for (const it of KATAKANA) {
    assert.equal(it.script, 'katakana', `${it.id}: script salah`);
    assert.ok(it.id?.startsWith('kata_'), `${it.id}: id harus berawalan kata_`);
    assert.ok(it.char?.length > 0, `${it.id}: char kosong`);
    assert.ok(it.type in EXPECTED, `${it.id}: type tidak dikenal (${it.type})`);
    assert.ok(it.row?.length > 0, `${it.id}: row kosong`);
  }
});

test('katakana: tidak ada romaji kosong kecuali penanda noStroke', () => {
  const empty = KATAKANA.filter((x) => !x.romaji);
  assert.deepEqual(empty, [], `romaji kosong: ${empty.map((x) => x.id).join(', ')}`);
});

test('katakana: ッ dan ー TIDAK ada di dataset kuis', () => {
  // Keduanya bukan suku kata → tidak punya romaji → kalau masuk pool kuis,
  // pemain dapat soal tanpa jawaban benar.
  const chars = KATAKANA.map((x) => x.char);
  assert.ok(!chars.includes('ッ'), 'ッ tidak boleh masuk katakana.json');
  assert.ok(!chars.includes('ー'), 'ー tidak boleh masuk katakana.json');
});

test('katakanaSpecial: ッ & ー ada di file terpisah (Belajar saja)', () => {
  const chars = SPECIAL.map((x) => x.char);
  assert.ok(chars.includes('ッ'), 'ッ harus ada di katakanaSpecial.json');
  assert.ok(chars.includes('ー'), 'ー harus ada di katakanaSpecial.json');
  for (const s of SPECIAL) {
    assert.equal(s.type, 'sokuon_choon');
    assert.ok(s.note_id && s.note_en, `${s.id}: catatan harus ada untuk kedua bahasa`);
  }
});

test('katakana: modern hanya berisi bunyi serapan (tidak ada di hiragana)', () => {
  // Hiragana tidak punya ファ/ティ/ヴ — kalau kelompok ini bocor ke hiragana,
  // tombol "modern" akan muncul di sana dan membingungkan.
  const modern = KATAKANA.filter((x) => x.type === 'modern');
  assert.equal(modern.length, 26);
  for (const it of modern) {
    assert.ok(it.char.length >= 2 || it.char === 'ヴ', `${it.id}: modern umumnya gabungan 2 karakter`);
  }
});

test('katakana: ヴ ditandai noStroke karena tidak ada data goresan', () => {
  // kanji-writer-data-jp tidak punya ヴ (1-satunya dari 84 item baru).
  // Tanpa penanda ini, fitur Menulis meminta /strokes/030f4.json yang 404.
  const vu = KATAKANA.find((x) => x.char === 'ヴ');
  assert.ok(vu, 'ヴ harus ada');
  assert.equal(vu.noStroke, true, 'ヴ harus punya noStroke: true');
});
