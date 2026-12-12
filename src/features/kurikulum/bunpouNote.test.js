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

// ── Versi Inggris ────────────────────────────────────────────────────────────
// BUG YANG DIKUNCI: dulu grammarNotes.json cuma punya `desc` (Indonesia), dan
// UI memakai `desc_en || desc`. Jadi saat bahasa diganti ke Inggris, halaman
// DIAM-DIAM menampilkan teks Indonesia — tanpa error, tanpa yang rusak.
// Itu jenis bug yang bisa lolos berbulan-bulan.

const semuaEntri = [
  ...Object.entries(GRAMMAR_NOTES).filter(([k]) => !k.startsWith('_')).map(([k, v]) => [`g:${k}`, v]),
  ...Object.entries(EXTRA).filter(([k]) => !k.startsWith('_')).map(([k, v]) => [`x:${k}`, v]),
];

const KATA_INDONESIA = /\b(dan|yang|dengan|untuk|adalah|tidak|dipakai|berarti|kalimat|kata|benda|kerja|sifat|tempat|waktu|orang|bentuk|juga|bisa|harus|tetapi|karena|supaya)\b/i;

test('setiap pola punya desc_en yang tidak kosong', () => {
  const bad = [];
  for (const [id, e] of semuaEntri) {
    if (!e.desc_en?.trim()) bad.push(`${id}: desc_en kosong`);
  }
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} pola tanpa penjelasan Inggris`);
});

test('setiap pola punya pola_en (rumus versi Inggris)', () => {
  const bad = [];
  for (const [id, e] of semuaEntri) {
    if (!e.pola_en?.trim()) bad.push(`${id}: pola_en kosong`);
  }
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} pola tanpa rumus Inggris`);
});

test('desc_en dan pola_en tidak mengandung kata Indonesia', () => {
  const bad = [];
  for (const [id, e] of semuaEntri) {
    if (KATA_INDONESIA.test(e.desc_en || '')) bad.push(`${id} desc_en: ${e.desc_en.slice(0, 60)}`);
    if (KATA_INDONESIA.test(e.pola_en || '')) bad.push(`${id} pola_en: ${e.pola_en}`);
  }
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} teks Inggris masih bahasa Indonesia`);
});

test('setiap contoh punya m_en', () => {
  const bad = [];
  for (const [id, e] of semuaEntri) {
    const ex = e.ex || [];
    const missing = ex.filter((x) => !x.m_en?.trim());
    if (missing.length) bad.push(`${id}: ${missing.length}/${ex.length} contoh tanpa m_en`);
  }
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} pola punya contoh tanpa terjemahan`);
});

test('m_en tidak mengandung karakter Jepang', () => {
  const JP = /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf]/;
  const bad = [];
  for (const [id, e] of semuaEntri) {
    for (const [i, x] of (e.ex || []).entries()) {
      if (JP.test(x.m_en || '')) bad.push(`${id} ex[${i}]: ${x.m_en}`);
    }
  }
  assert.deepEqual(bad.slice(0, 10), []);
});

test('semua 文型 siap tampil dalam bahasa Inggris', () => {
  // yang paling penting: tidak ada 文型 yang jadi kosong saat bahasa = Inggris
  const byId = new Map(semuaEntri);
  const bad = [];
  for (const c of chapters) {
    for (const b of c.bunpou) {
      if (!b.note) continue;
      const e = byId.get(b.note);
      if (!e) { bad.push(`bab ${c.chapter} 文型 ${b.no}: catatan tidak ada (${b.note})`); continue; }
      if (!e.desc_en?.trim()) bad.push(`bab ${c.chapter} 文型 ${b.no}: desc_en kosong`);
      if (!e.pola_en?.trim()) bad.push(`bab ${c.chapter} 文型 ${b.no}: pola_en kosong`);
      for (const [i, x] of (e.ex || []).entries()) {
        if (!x.m_en?.trim()) bad.push(`bab ${c.chapter} 文型 ${b.no} ex[${i}]: m_en kosong`);
      }
    }
  }
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} 文型 belum siap bahasa Inggris`);
});

test('bunpouNote.js tidak memakai fallback diam-diam ke Indonesia', () => {
  // regresi: `desc_en || desc` membuat halaman Inggris menampilkan Indonesia.
  // Yang berbahaya adalah jatuh ke field Indonesia (`|| desc`, `|| pola`).
  // Default ke string kosong (`|| ""`) aman — itu justru yang diinginkan.
  const src = readFileSync(join(ROOT, 'src/features/kurikulum/bunpouNote.js'), 'utf8');
  assert.ok(!/desc_en\s*\|\|\s*(entry\.)?desc\b(?!_)/.test(src),
    'bunpouNote.js tidak boleh memakai desc_en || desc');
  assert.ok(!/pola_en\s*\|\|\s*(entry\.)?pola\b(?!_)/.test(src),
    'bunpouNote.js tidak boleh memakai pola_en || pola');
});
