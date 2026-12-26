import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { nextChapterOf, prevChapterOf, isLastChapter } from "./chapterNav.js";

// Guard tombol "lanjut ke bab selanjutnya" di halaman baca /kurikulum/:chapter.
//
// Kenapa perlu: tombol ini gampang rusak dengan dua cara —
//   1. nomor bab dikarang (chapter + 1) padahal bab itu tidak ada di data
//   2. bab terakhir tetap menampilkan tombol → klik = halaman "bab tidak
//      ditemukan"
// Keduanya tidak error, cuma bikin pemain nyangkut. Jadi dikunci di sini.

const ROOT = process.cwd();
const CUR = JSON.parse(readFileSync(join(ROOT, "src/data/curriculum.json"), "utf8"));
const READER = readFileSync(join(ROOT, "src/features/kurikulum/ChapterReader.jsx"), "utf8");
const chapters = CUR.chapters;

test("nextChapterOf mengembalikan bab berikutnya", () => {
  assert.equal(nextChapterOf(chapters, 1).chapter, 2);
  assert.equal(nextChapterOf(chapters, 24).chapter, 25);
});

test("nextChapterOf null untuk bab terakhir (25)", () => {
  assert.equal(nextChapterOf(chapters, 25), null);
  assert.equal(isLastChapter(chapters, 25), true);
  assert.equal(isLastChapter(chapters, 24), false);
});

test("nextChapterOf tidak mengarang bab yang tidak ada di data", () => {
  // nomor 99 tidak ada di data → null, bukan { chapter: 100 }
  assert.equal(nextChapterOf(chapters, 99), null);
  // data bab bolong: 1 ada, 2 tidak → null
  assert.equal(nextChapterOf([{ chapter: 1 }, { chapter: 3 }], 1), null);
});

test("nextChapterOf aman untuk input aneh", () => {
  assert.equal(nextChapterOf(null, 1), null);
  assert.equal(nextChapterOf(chapters, NaN), null);
  assert.equal(nextChapterOf(chapters, undefined), null);
  assert.equal(nextChapterOf(chapters, "1"), null);
});

test("prevChapterOf mengembalikan bab sebelumnya, null di bab 1", () => {
  assert.equal(prevChapterOf(chapters, 2).chapter, 1);
  assert.equal(prevChapterOf(chapters, 1), null);
});

test("semua bab 1–24 punya bab berikutnya, dan rantainya nyambung 1..25", () => {
  const rantai = [];
  let cur = chapters[0];
  while (cur) {
    rantai.push(cur.chapter);
    cur = nextChapterOf(chapters, cur.chapter);
  }
  assert.deepEqual(rantai, Array.from({ length: 25 }, (_, i) => i + 1));
});

test("ChapterReader memakai nextChapterOf, bukan chapter + 1", () => {
  assert.ok(/nextChapterOf/.test(READER), "harus memakai nextChapterOf");
  assert.ok(!/chapter\.chapter\s*\+\s*1/.test(READER), "jangan mengarang nomor bab dengan + 1");
});

test("tombol lanjut hanya muncul kalau ada bab berikutnya", () => {
  // ada cabang `if (!next)` yang menampilkan penanda bab terakhir
  assert.ok(/if\s*\(\s*!next\s*\)/.test(READER), "harus ada guard !next");
  assert.ok(/bab terakhir kurikulum/.test(READER), "harus ada teks bab terakhir");
  assert.ok(/Lanjut ke bab selanjutnya/.test(READER), "label tombol lanjut hilang");
});

test("tombol lanjut mengarah ke /kurikulum/<bab berikutnya>", () => {
  assert.ok(/navigate\(`\/kurikulum\/\$\{next\.chapter\}`\)/.test(READER),
    "tujuan tombol harus /kurikulum/<next.chapter>");
});

test("label tombol lanjut punya versi Inggris", () => {
  assert.ok(READER.includes("Next chapter"), "label Inggris hilang");
  assert.ok(READER.includes("last chapter of the curriculum"), "penanda bab terakhir EN hilang");
});

test("pindah bab mengembalikan scroll ke atas", () => {
  assert.ok(/window\.scrollTo\(\{\s*top:\s*0/.test(READER), "harus scrollTo top saat bab berganti");
  assert.ok(/useEffect\(/.test(READER), "harus pakai useEffect untuk scroll reset");
});
