import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Guard penjelasan 文型 — memastikan tiap pola yang ditampilkan di halaman baca
// benar-benar punya penjelasan, bukan cuma kalimat buku tanpa keterangan.
//
// Kenapa penting: halaman baca /kurikulum/:chapter menampilkan "rumus + kenapa
// begitu + contoh". Kalau satu 文型 tidak punya penjelasan, bagian itu jatuh ke
// teks "belum ditulis" — pemain belajar pola tanpa tahu artinya. Itu persis
// keluhan awal ("cuma daftar pola, nggak dijelasin").

const ROOT = process.cwd();
const CURRICULUM = JSON.parse(readFileSync(join(ROOT, 'src/data/curriculum.json'), 'utf8'));
const GRAMMAR_NOTES = JSON.parse(readFileSync(join(ROOT, 'src/data/grammarNotes.json'), 'utf8'));
const EXTRA = JSON.parse(readFileSync(join(ROOT, 'src/data/bunpouExtra.json'), 'utf8'));

const chapters = CURRICULUM.chapters;

function lookup(note) {
  if (!note) return null;
  const [kind, id] = note.split(':');
  const src = kind === 'x' ? EXTRA : GRAMMAR_NOTES;
  return src[id] || null;
}

test('setiap 文型 punya kunci penjelasan', () => {
  const bad = [];
  for (const c of chapters) {
    for (const b of c.bunpou) {
      if (!b.note) bad.push(`bab ${c.chapter} 文型 ${b.no}: note kosong`);
    }
  }
  assert.deepEqual(bad, []);
});

test('setiap kunci penjelasan benar-benar ada di sumbernya', () => {
  const bad = [];
  for (const c of chapters) {
    for (const b of c.bunpou) {
      if (b.note && !lookup(b.note)) {
        bad.push(`bab ${c.chapter} 文型 ${b.no}: "${b.note}" tidak ditemukan`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('tiap penjelasan punya rumus, deskripsi Indonesia, dan contoh', () => {
  const bad = [];
  const seen = new Set();
  for (const c of chapters) {
    for (const b of c.bunpou) {
      if (!b.note || seen.has(b.note)) continue;
      seen.add(b.note);
      const n = lookup(b.note);
      if (!n) continue;
      if (!n.pola?.trim()) bad.push(`${b.note}: pola kosong`);
      if (!n.desc?.trim()) bad.push(`${b.note}: desc kosong`);
      if (n.desc && n.desc.length < 60) bad.push(`${b.note}: desc terlalu pendek (${n.desc.length})`);
      if (!Array.isArray(n.ex) || n.ex.length === 0) bad.push(`${b.note}: contoh kosong`);
      for (const e of n.ex || []) {
        if (!e.w) bad.push(`${b.note}: contoh tanpa kalimat`);
        if (!e.m) bad.push(`${b.note}: contoh tanpa arti`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('deskripsi penjelasan berbahasa Indonesia, bukan Inggris', () => {
  // Heuristik: deskripsi Indonesia memakai kata seperti "dipakai", "adalah",
  // "kalau", "bentuk". Kalau sama sekali tidak ada, kemungkinan masih Inggris.
  const idMarkers = /\b(dipakai|adalah|kalau|bentuk|dari|untuk|dengan|tidak|yang)\b/i;
  const bad = [];
  const seen = new Set();
  for (const c of chapters) {
    for (const b of c.bunpou) {
      if (!b.note || seen.has(b.note)) continue;
      seen.add(b.note);
      const n = lookup(b.note);
      if (n?.desc && !idMarkers.test(n.desc)) bad.push(`${b.note}: "${n.desc.slice(0, 50)}..."`);
    }
  }
  assert.deepEqual(bad, []);
});

test('setiap bab punya minimal satu penjelasan berbeda', () => {
  const bad = [];
  for (const c of chapters) {
    const uniq = new Set(c.bunpou.map((b) => b.note).filter(Boolean));
    if (uniq.size === 0) bad.push(`bab ${c.chapter}: tidak ada penjelasan sama sekali`);
  }
  assert.deepEqual(bad, []);
});
