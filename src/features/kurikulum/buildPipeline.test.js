import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Guard alur build kurikulum.
//
// BUG YANG DIKUNCI: dulu ada DUA script terpisah —
//   build-curriculum.mjs   (menyusun curriculum.json)
//   link-bunpou-notes.mjs  (menempelkan `note` ke tiap 文型)
// Menjalankan build-curriculum SETELAH link menghapus semua `note` tanpa
// peringatan. Halaman baca langsung kehilangan penjelasan pola, dan tidak ada
// error sama sekali — hanya teks "penjelasan belum ditulis".
//
// Sekarang pemetaan `note` ada DI DALAM build-curriculum.mjs, jadi satu
// perintah menghasilkan data yang lengkap.

const ROOT = process.cwd();
const cur = JSON.parse(readFileSync(join(ROOT, 'src/data/curriculum.json'), 'utf8'));
const buildSrc = readFileSync(join(ROOT, 'scripts/build-curriculum.mjs'), 'utf8');

test('setiap 文型 punya kunci penjelasan setelah build', () => {
  const bad = [];
  for (const ch of cur.chapters) {
    for (const b of ch.bunpou) {
      if (!b.note) bad.push(`bab ${ch.chapter} 文型 ${b.no}`);
    }
  }
  assert.deepEqual(bad, [], `${bad.length} 文型 kehilangan kunci penjelasan`);
});

test('build-curriculum.mjs sendiri yang memasang note (bukan script lain)', () => {
  // kalau baris ini hilang, menjalankan build akan mengosongkan note lagi
  assert.ok(/BUNPOU_NOTE_MAP/.test(buildSrc),
    'build-curriculum.mjs harus memuat BUNPOU_NOTE_MAP');
  assert.ok(/note:\s*key|note\s*=\s*key|\.\.\.b,\s*note/.test(buildSrc),
    'build-curriculum.mjs harus memasang field note');
});

test('setiap bab punya judul Indonesia dan Inggris setelah build', () => {
  const bad = [];
  for (const ch of cur.chapters) {
    if (!ch.title_id) bad.push(`bab ${ch.chapter}: title_id`);
    if (!ch.title_en) bad.push(`bab ${ch.chapter}: title_en`);
  }
  assert.deepEqual(bad, []);
});

test('setiap kosakata punya arti Indonesia dan Inggris setelah build', () => {
  const bad = [];
  for (const ch of cur.chapters) {
    for (const w of ch.kotoba) {
      if (!w.m) bad.push(`bab ${ch.chapter} ${w.w}: m`);
      if (!w.en) bad.push(`bab ${ch.chapter} ${w.w}: en`);
    }
  }
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} kosakata tidak lengkap`);
});
