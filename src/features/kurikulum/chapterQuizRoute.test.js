import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Guard rute kuis bab /kurikulum/:chapter/quiz.
//
// BUG YANG DIKUNCI (2026-12-30): di App.jsx rute ini di-lazy dengan
//   lazy(() => import("./features/kurikulum/ChapterQuiz"))
// Di filesystem case-insensitive (Windows/macOS) specifier tanpa ekstensi itu
// resolve ke `chapterQuiz.js` — bank soal MURNI (tanpa `default export`),
// bukan komponen `ChapterQuiz.jsx`. React.lazy lalu menerima modul tanpa
// default dan melempar "Cannot convert object to primitive value" →
// halaman kuis jatuh ke ErrorBoundary ("Ada yang rusak di halaman ini").
//
// Perbaikannya: specifier WAJIB ber-ekstensi `.jsx` (nama file yang benar).
// Test ini membaca sumber supaya bug itu tidak bisa kembali.

const ROOT = process.cwd();
const app = readFileSync(join(ROOT, "src", "App.jsx"), "utf8");

test("App.jsx: import ChapterQuiz memakai ekstensi .jsx (bukan chapterQuiz.js)", () => {
  const m = app.match(/lazy\s*\(\s*\(\)\s*=>\s*import\(\s*["']([^"']*ChapterQuiz[^"']*)["']\s*\)\s*\)/);
  assert.ok(m, "tidak menemukan lazy import untuk ChapterQuiz di App.jsx");
  assert.ok(m[1].endsWith(".jsx"),
    `specifier harus ber-ekstensi .jsx, dapat: ${m[1]} — tanpa ekstensi resolve ke chapterQuiz.js (tanpa default)`);
});

test("App.jsx: rute /kurikulum/:chapter/quiz terdaftar", () => {
  assert.ok(/path=["']\/kurikulum\/:chapter\/quiz["']/.test(app),
    "rute /kurikulum/:chapter/quiz harus ada di App.jsx");
});

test("file komponen ChapterQuiz.jsx benar-benar punya default export", () => {
  const src = readFileSync(join(ROOT, "src", "features", "kurikulum", "ChapterQuiz.jsx"), "utf8");
  assert.ok(/export default function ChapterQuiz/.test(src),
    "ChapterQuiz.jsx harus punya default export");
});

test("chapterQuiz.js (bank soal) TIDAK punya default export — bukan komponen", () => {
  // Kalau suatu hari ada yang menambah `export default` di sini, test ini
  // menandai bahwa specifier tanpa ekstensi jadi ambigu lagi.
  const src = readFileSync(join(ROOT, "src", "features", "kurikulum", "chapterQuiz.js"), "utf8");
  assert.ok(!/export default/.test(src),
    "chapterQuiz.js tidak boleh punya default export (itu bank soal, bukan komponen)");
});

// ── Bug lanjutan: state kuis lama terbawa saat pindah bab ───────────────────
// Rute yang sama dipakai semua bab (/kurikulum/:chapter/quiz), jadi React TIDAK
// me-remount komponen saat :chapter berubah. Setelah selesai kuis bab 2 lalu
// klik "Lanjut Bab 3", URL jadi /kurikulum/3/quiz tetapi layar masih menampilkan
// "Hasil Kuis" bab 2 (skor & rincian bab 2) di bawah judul bab 3.
// Perbaikannya: reset index/picked/answered/results/finished begitu chapterNo
// berubah. Test ini mengunci keberadaan reset itu.
test("ChapterQuiz.jsx: state sesi di-reset saat nomor bab berubah", () => {
  const src = readFileSync(join(ROOT, "src", "features", "kurikulum", "ChapterQuiz.jsx"), "utf8");
  assert.match(src, /sessionChapter/, "harus ada penanda bab sesi (sessionChapter)");
  const m = src.match(/if\s*\(\s*sessionChapter\s*!==\s*chapterNo\s*\)\s*\{([\s\S]*?)\n\s*\}/);
  assert.ok(m, "harus ada blok `if (sessionChapter !== chapterNo) { ... }`");
  const body = m[1];
  for (const field of ["setSeed", "setIndex", "setPicked", "setAnswered", "setResults", "setFinished"]) {
    assert.ok(body.includes(`${field}(`), `reset harus memanggil ${field}(...)`);
  }
  assert.match(body, /setFinished\s*\(\s*false\s*\)/, "finished harus direset ke false");
});

test("ChapterQuiz.jsx: 'Lanjut Bab' menuju kuis bab berikutnya (bukan bab yang sama)", () => {
  const src = readFileSync(join(ROOT, "src", "features", "kurikulum", "ChapterQuiz.jsx"), "utf8");
  assert.match(src, /onNext=\{\(\)\s*=>\s*next\s*&&\s*navigate\(`\/kurikulum\/\$\{next\.chapter\}\/quiz`\)\}/,
    "onNext harus navigate ke /kurikulum/${next.chapter}/quiz");
  assert.match(src, /onBackToChapter=\{\(\)\s*=>\s*navigate\(`\/kurikulum\/\$\{chapter\.chapter\}`\)\}/,
    "tombol kembali harus ke halaman baca bab ini");
});
