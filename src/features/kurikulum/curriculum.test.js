import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// Guard kurikulum MNN — mengunci kontrak curriculum.json.
//
// Kenapa perlu: file ini menggantikan syllabus.json + mondai-chapters.json yang
// dulu saling bertentangan (judul bab beda, 4 bab tanpa grammar, 24/25 objectives
// template). Tanpa guard, kerusakan yang sama bisa masuk lagi tanpa ketahuan.

const ROOT = process.cwd();
const CURRICULUM = JSON.parse(readFileSync(join(ROOT, 'src/data/curriculum.json'), 'utf8'));
const GRAMMAR = JSON.parse(readFileSync(join(ROOT, 'src/data/grammar.json'), 'utf8'));
const MONDAI = JSON.parse(readFileSync(join(ROOT, 'src/data/mondai.json'), 'utf8'));

const chapters = CURRICULUM.chapters;

test('kurikulum berisi 25 bab, nomor 1-25 berurutan tanpa bolong', () => {
  assert.equal(chapters.length, 25);
  const nums = chapters.map((c) => c.chapter);
  assert.deepEqual(nums, Array.from({ length: 25 }, (_, i) => i + 1));
});

test('tiap bab punya judul, judul Indonesia, dan 文型 minimal satu', () => {
  const bad = [];
  for (const c of chapters) {
    if (!c.title?.trim()) bad.push(`bab ${c.chapter}: title kosong`);
    if (!c.title_id?.trim()) bad.push(`bab ${c.chapter}: title_id kosong`);
    if (!c.bunpou?.length) bad.push(`bab ${c.chapter}: 文型 kosong`);
  }
  assert.deepEqual(bad, []);
});

test('tiap bab punya 例文 minimal satu dan 会話 lengkap', () => {
  const bad = [];
  for (const c of chapters) {
    if (!c.reibun?.length) bad.push(`bab ${c.chapter}: 例文 kosong`);
    if (!c.conversation?.title?.trim()) bad.push(`bab ${c.chapter}: judul 会話 kosong`);
    if (!c.conversation?.lines?.length) bad.push(`bab ${c.chapter}: isi 会話 kosong`);
    for (const line of c.conversation?.lines || []) {
      if (!line.speaker?.trim()) bad.push(`bab ${c.chapter}: baris 会話 tanpa penutur`);
      if (!line.text?.trim()) bad.push(`bab ${c.chapter}: baris 会話 tanpa teks`);
    }
  }
  assert.deepEqual(bad, []);
});

test('tiap bab punya kosakata dengan kata + arti Indonesia', () => {
  const bad = [];
  for (const c of chapters) {
    if (!c.kotoba?.length) bad.push(`bab ${c.chapter}: kosakata kosong`);
    for (const w of c.kotoba || []) {
      if (!w.w?.trim()) bad.push(`bab ${c.chapter}: kata tanpa bentuk`);
      if (!w.m?.trim()) bad.push(`bab ${c.chapter}/${w.w}: arti Indonesia kosong`);
      if (!('k' in w)) bad.push(`bab ${c.chapter}/${w.w}: field kanji tidak ada`);
    }
  }
  assert.deepEqual(bad, []);
});

test('tidak ada kata kembar dalam satu bab', () => {
  const bad = [];
  for (const c of chapters) {
    const words = c.kotoba.map((w) => w.w);
    const dup = words.filter((w, i) => words.indexOf(w) !== i);
    if (dup.length) bad.push(`bab ${c.chapter}: ${[...new Set(dup)].join(', ')}`);
  }
  assert.deepEqual(bad, []);
});

test('semua grammarIds yang dipakai benar-benar ada di grammar.json', () => {
  const ids = new Set(GRAMMAR.map((g) => g.id));
  const bad = [];
  for (const c of chapters) {
    for (const gid of c.grammarIds || []) {
      if (!ids.has(gid)) bad.push(`bab ${c.chapter}: ${gid} tidak ada di grammar.json`);
    }
  }
  assert.deepEqual(bad, []);
});

test('semua mondaiIds menunjuk soal yang ada dan babnya cocok', () => {
  const byId = new Map(MONDAI.map((q) => [q.id, q]));
  const bad = [];
  for (const c of chapters) {
    for (const mid of c.mondaiIds || []) {
      const q = byId.get(mid);
      if (!q) { bad.push(`bab ${c.chapter}: mondai ${mid} tidak ada`); continue; }
      if (q.chapter !== c.chapter) bad.push(`bab ${c.chapter}: mondai ${mid} milik bab ${q.chapter}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('video null kalau belum ada, dan youtubeId valid kalau diisi', () => {
  const bad = [];
  for (const c of chapters) {
    const v = c.video;
    if (!v || !('youtubeId' in v)) { bad.push(`bab ${c.chapter}: field video tidak ada`); continue; }
    if (v.youtubeId === null) continue;
    // ID YouTube = 11 karakter [A-Za-z0-9_-]
    if (!/^[A-Za-z0-9_-]{11}$/.test(v.youtubeId)) {
      bad.push(`bab ${c.chapter}: youtubeId "${v.youtubeId}" bukan 11 karakter valid`);
    }
  }
  assert.deepEqual(bad, []);
});

test('tidak ada audio yang dirujuk tapi file-nya tidak ada', () => {
  // Keputusan: 会話 tanpa audio dulu. Kalau nanti diisi, harus file nyata.
  const audioDir = join(ROOT, 'public/audio');
  const files = new Set(readdirSync(audioDir).map((n) => '/audio/' + n));
  const bad = [];
  for (const c of chapters) {
    const a = c.conversation?.audio;
    if (a && !files.has(a)) bad.push(`bab ${c.chapter}: audio ${a} tidak ada`);
  }
  assert.deepEqual(bad, []);
});

test('tiap bab punya minimal 1 soal mondai tersambung', () => {
  const bad = chapters.filter((c) => !c.mondaiIds?.length).map((c) => c.chapter);
  assert.deepEqual(bad, [], `bab tanpa soal: ${bad.join(', ')}`);
});
