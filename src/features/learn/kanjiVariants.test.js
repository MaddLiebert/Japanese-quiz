import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

// Guard Poin 4B — varian kosakata di info kanji.
//
// Kenapa perlu test terpisah dari notes.test.js: file itu hanya memastikan setiap
// kanji PUNYA catatan. Setelah scope v3.0 tiap kanji wajib punya >= 4 contoh kata,
// dan setiap contoh wajib punya bacaan + arti + romaji. Tanpa guard ini, entri
// setengah jadi (contoh tanpa romaji, atau arti kosong) bisa lolos ke pemain dan
// mereka belajar hal yang salah tanpa ada yang menangkap.

const load = (name) =>
  JSON.parse(readFileSync(new URL(`../../data/${name}.json`, import.meta.url), "utf8"));

const kanjiData = load("kanji");
const kanjiNotes = load("kanjiNotes");
delete kanjiNotes._readme;

const MIN_EXAMPLES = 4;

test("tiap kanji punya minimal 4 contoh kata", () => {
  const short = kanjiData
    .filter((k) => (kanjiNotes[k.id]?.ex || []).length < MIN_EXAMPLES)
    .map((k) => `${k.id}/${k.char} (${(kanjiNotes[k.id]?.ex || []).length})`);
  assert.deepEqual(short, [], `kanji dengan <${MIN_EXAMPLES} contoh: ${short.join(", ")}`);
});

test("tiap contoh punya kata, bacaan, arti Indonesia, dan romaji", () => {
  const bad = [];
  for (const k of kanjiData) {
    for (const e of kanjiNotes[k.id]?.ex || []) {
      if (!e.w) bad.push(`${k.id}: contoh tanpa kata`);
      if (!e.k) bad.push(`${k.id}/${e.w}: bacaan kosong`);
      if (!e.m || !e.m.trim()) bad.push(`${k.id}/${e.w}: arti kosong`);
      // format bacaan wajib "かな (romaji)" — konsisten dengan UI NotesPanel.
      // Spasi di dalam romaji diizinkan: 7 entri lama menulis partikel terpisah
      // ("onna no hito", "ato de") dan itu memang lebih mudah dibaca pemula.
      if (e.k && !/^[^()]+\([a-z ]+\)$/.test(e.k.replace(/\s+/g, " ").trim())) {
        bad.push(`${k.id}/${e.w}: bacaan bukan format "kana (romaji)": "${e.k}"`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test("tiap kanji muncul di semua contohnya sendiri", () => {
  // Kalau contoh kata tidak memuat kanji yang dijelaskan, pemain akan bingung
  // kenapa kartu 火 menampilkan kata yang tidak ada hubungannya.
  const bad = [];
  for (const k of kanjiData) {
    for (const e of kanjiNotes[k.id]?.ex || []) {
      if (!e.w.includes(k.char)) bad.push(`${k.id}/${k.char}: contoh "${e.w}" tidak memuat kanji ini`);
    }
  }
  assert.deepEqual(bad, []);
});

test("tidak ada kata contoh kembar dalam satu kanji", () => {
  const bad = [];
  for (const k of kanjiData) {
    const words = (kanjiNotes[k.id]?.ex || []).map((e) => e.w);
    const dup = words.filter((w, i) => words.indexOf(w) !== i);
    if (dup.length) bad.push(`${k.id}: ${dup.join(", ")}`);
  }
  assert.deepEqual(bad, []);
});

test("arti contoh berbahasa Indonesia, bukan Inggris", () => {
  // Heuristik ringan: gloss Inggris dari JMdict hampir selalu memakai kata
  // fungsi yang tidak muncul di arti Indonesia yang kita tulis manual.
  const englishMarkers = /\b(the|a|an|of|to|and|with|from|is|are|was|were)\b/i;
  const bad = [];
  for (const k of kanjiData) {
    for (const e of kanjiNotes[k.id]?.ex || []) {
      if (e.m && englishMarkers.test(e.m)) bad.push(`${k.id}/${e.w}: "${e.m}"`);
    }
  }
  assert.deepEqual(bad, [], `arti terlihat bahasa Inggris: ${bad.join(", ")}`);
});
