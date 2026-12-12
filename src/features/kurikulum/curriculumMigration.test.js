import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// Guard migrasi kurikulum: SATU sumber kebenaran.
//
// MASALAH YANG DIKUNCI:
// Dulu ada DUA definisi kurikulum yang saling bertentangan:
//   syllabus.json        — 25 bab, 4 di antaranya tanpa grammar
//   mondai-chapters.json — 25 bab dengan judul generik "Perkenalan Dasar",
//                          objectives template, dan 50 referensi audio mati
// UI memakai keduanya, jadi data buku MNN yang sebenarnya (curriculum.json)
// tidak pernah tampil. mondai-chapters.json bahkan merender `description_id`
// yang TIDAK ADA di datanya → teks kosong tanpa error.
//
// Sekarang: curriculum.json satu-satunya sumber. Dua file lama dihapus.

const ROOT = process.cwd();

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) out.push(...walk(p));
    else if (/\.(jsx?|mjs)$/.test(name) && !/\.test\./.test(name)) out.push(p);
  }
  return out;
}

const SUMBER = [...walk(join(ROOT, 'src/pages')), ...walk(join(ROOT, 'src/features')), ...walk(join(ROOT, 'src/utils'))];

test('syllabus.json sudah dihapus', () => {
  assert.equal(existsSync(join(ROOT, 'src/data/syllabus.json')), false,
    'syllabus.json harus dihapus — curriculum.json menggantikannya');
});

test('mondai-chapters.json sudah dihapus', () => {
  assert.equal(existsSync(join(ROOT, 'src/data/mondai-chapters.json')), false,
    'mondai-chapters.json harus dihapus — kurikulum kedua yang tidak sinkron');
});

test('tidak ada kode yang masih mengimpor data kurikulum lama', () => {
  const bad = [];
  for (const f of SUMBER) {
    const src = readFileSync(f, 'utf8');
    // abaikan komentar (boleh menyebut nama file untuk dokumentasi migrasi)
    const kode = src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ');
    if (/from\s+["'][^"']*(syllabus|mondai-chapters)\.json["']/.test(kode)) {
      bad.push(f.slice(ROOT.length + 1).split('\\').join('/'));
    }
  }
  assert.deepEqual(bad, [], 'masih ada import ke data kurikulum lama');
});

test('curriculum.json punya semua yang dibutuhkan UI', () => {
  const cur = JSON.parse(readFileSync(join(ROOT, 'src/data/curriculum.json'), 'utf8'));
  assert.equal(cur.chapters.length, 25);

  const bad = [];
  for (const ch of cur.chapters) {
    if (!ch.id) bad.push(`bab ${ch.chapter}: id`);
    if (!ch.title) bad.push(`bab ${ch.chapter}: title`);
    if (!ch.title_id) bad.push(`bab ${ch.chapter}: title_id`);
    if (!ch.title_en) bad.push(`bab ${ch.chapter}: title_en`);
    if (!Array.isArray(ch.bunpou) || !ch.bunpou.length) bad.push(`bab ${ch.chapter}: bunpou`);
    if (!Array.isArray(ch.kotoba) || !ch.kotoba.length) bad.push(`bab ${ch.chapter}: kotoba`);
  }
  assert.deepEqual(bad.slice(0, 10), []);
});

test('MondaiChapterFlow mengambil soal dari mondai.json, bukan data lama', () => {
  const src = readFileSync(join(ROOT, 'src/features/quiz/MondaiChapterFlow.jsx'), 'utf8');
  assert.ok(/from\s+["'][^"']*curriculum\.json["']/.test(src), 'harus memakai curriculum.json');
  assert.ok(/from\s+["'][^"']*mondai\.json["']/.test(src), 'harus memakai mondai.json untuk soal');
});

test('semua soal mondai tersambung ke bab (tidak ada yang yatim)', () => {
  const cur = JSON.parse(readFileSync(join(ROOT, 'src/data/curriculum.json'), 'utf8'));
  const m = JSON.parse(readFileSync(join(ROOT, 'src/data/mondai.json'), 'utf8'));
  const soal = Array.isArray(m) ? m : (m.questions || []);
  const byId = new Map(soal.map((q) => [q.id, q]));

  let tersambung = 0;
  const hilang = [];
  for (const ch of cur.chapters) {
    for (const id of ch.mondaiIds || []) {
      if (byId.has(id)) tersambung++;
      else hilang.push(`bab ${ch.chapter}: ${id}`);
    }
  }
  assert.deepEqual(hilang, [], 'ada mondaiId yang tidak ada di mondai.json');
  assert.equal(tersambung, 87, `soal tersambung harus 87, dapat ${tersambung}`);
});

test('tidak ada render field yang tidak ada di data (bug description_id)', () => {
  // mondai-chapters.json dulu merender chapter.description_id padahal field itu
  // tidak pernah ada → teks kosong tanpa error apa pun
  const src = readFileSync(join(ROOT, 'src/features/quiz/MondaiChapterFlow.jsx'), 'utf8');
  assert.ok(!/chapter\.description_(id|en)/.test(src),
    'jangan render description_id/description_en — field itu tidak ada di data');
});
