// Pulihkan kunci kotobaKanji.json dari BENTUK KANJI ke ID KATA.
//
// ── Kenapa ini perlu ────────────────────────────────────────────────────────
// Commit 2b4f907 mengubah kunci peta dari id kata ("v_taberu") menjadi bentuk
// kanji ("食べる") untuk membuang SATU duplikat: 道 dipakai v_michi ("jalan")
// dan v_michibata ("jalanan"). Tapi semua konsumen masih mencari dengan item.id:
//   useQuizSession.js · Learn.jsx · Practice.jsx · Review.jsx · kotobaReading.js
// Akibatnya furigana 0 dari 876 kata dan mode SULIT Kotoba (kanji → hiragana)
// mati total tanpa pesan error.
//
// Duplikat 道 sebenarnya SUDAH ditangani di sisi builder: buildKotobaReadingQuiz
// memakai `usedForms` untuk membuang bentuk kanji yang muncul dua kali. Jadi
// perbaikan yang benar = mengembalikan kunci ke id, BUKAN mengubah kunci.
//
// ── Cara memetakan id → kanji (tanpa menebak) ───────────────────────────────
// Pasangan id↔kanji dipulihkan dari commit 2b4f907~1 (versi sebelum kerusakan),
// yang isinya { "v_ichi": {k:"一", r:"いち"}, ... } — sumber otoritatif.
// Untuk id yang bentuk kanjinya dipakai dua kata (道), pasangan lama yang
// menentukan; kalau tidak ada, dipakai urutan kemunculan di kotoba.json.
//
// Jalankan: node scripts/fix-kotoba-kanji-keys.cjs
//   --check   hanya laporkan, tidak menulis
const { readFileSync, writeFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { join } = require('node:path');

const ROOT = join(__dirname, '..');
const MAP_PATH = join(ROOT, 'src', 'data', 'kotobaKanji.json');
const KOTOBA_PATH = join(ROOT, 'src', 'data', 'kotoba.json');
const CHECK_ONLY = process.argv.includes('--check');

const current = JSON.parse(readFileSync(MAP_PATH, 'utf8'));
const kotoba = JSON.parse(readFileSync(KOTOBA_PATH, 'utf8'));
const idsInKotoba = new Set(kotoba.map((x) => x.id));

// ── Sumber otoritatif: versi sebelum 2b4f907 ────────────────────────────────
let previous = {};
try {
  const raw = execFileSync('git', ['show', '2b4f907~1:src/data/kotobaKanji.json'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  previous = JSON.parse(raw);
} catch (err) {
  console.error('GAGAL membaca versi lama dari git:', err.message);
  process.exit(1);
}

// Sudah dalam bentuk id-keyed? Berarti tidak perlu apa-apa.
const currentKeys = Object.keys(current);
const alreadyIdKeyed = currentKeys.filter((k) => idsInKotoba.has(k)).length;
if (alreadyIdKeyed === currentKeys.length) {
  console.log('Sudah berbentuk id-keyed — tidak ada yang perlu diubah.');
  process.exit(0);
}

// ── Bangun peta bentuk kanji → [id, ...] dari versi lama ────────────────────
// Urutan mengikuti kotoba.json supaya deterministik.
const idsByKanji = new Map();
for (const item of kotoba) {
  const prev = previous[item.id];
  if (!prev || !prev.k) continue;
  if (!idsByKanji.has(prev.k)) idsByKanji.set(prev.k, []);
  idsByKanji.get(prev.k).push(item.id);
}

// ── Susun ulang: tiap bentuk kanji di `current` → id kata pemiliknya ────────
const out = {};
const problems = [];
let mapped = 0;
const seenKanji = new Set();

for (const [kanji, value] of Object.entries(current)) {
  seenKanji.add(kanji);
  const ids = idsByKanji.get(kanji);
  if (!ids || ids.length === 0) {
    problems.push(`bentuk kanji "${kanji}" tidak punya id di data lama`);
    continue;
  }
  // Bentuk kanji yang dipakai >1 kata (道): beri entri ke SEMUA id-nya.
  // Soal kembar dicegah `usedForms` di buildKotobaReadingQuiz.
  for (const id of ids) {
    out[id] = value;
    mapped += 1;
  }
}

// ── Id yang hilang karena duplikat: pastikan tetap dapat entri ──────────────
const missing = [...idsInKotoba].filter((id) => previous[id]?.k && !out[id]);
for (const id of missing) {
  const kanji = previous[id].k;
  const value = current[kanji];
  if (value) {
    out[id] = value;
    mapped += 1;
  } else {
    problems.push(`id "${id}" (${kanji}) tidak menemukan nilai`);
  }
}

const outKeys = Object.keys(out);
const extra = outKeys.filter((k) => !idsInKotoba.has(k));

console.log('── Ringkasan ──');
console.log(`kunci masuk          : ${currentKeys.length} (bentuk kanji)`);
console.log(`kunci keluar         : ${outKeys.length} (id kata)`);
console.log(`id terpetakan        : ${mapped}`);
console.log(`kunci bukan-id       : ${extra.length}${extra.length ? ` → ${extra.slice(0, 5).join(', ')}` : ''}`);
console.log(`masalah              : ${problems.length}`);
for (const p of problems.slice(0, 10)) console.log(`  ! ${p}`);

// ── Validasi sebelum menulis ────────────────────────────────────────────────
const fatal = [];
if (problems.length) fatal.push('ada bentuk kanji tanpa id');
if (extra.length) fatal.push('ada kunci yang bukan id kata');
if (outKeys.length < 600) fatal.push(`hasil terlalu kecil (${outKeys.length})`);
for (const id of outKeys) {
  const e = out[id];
  if (!e || typeof e.k !== 'string' || typeof e.r !== 'string' || !e.k || !e.r) {
    fatal.push(`entri ${id} tidak lengkap`);
    break;
  }
}

if (fatal.length) {
  console.error('\nDIBATALKAN — file TIDAK ditulis:');
  for (const f of fatal) console.error(`  ✖ ${f}`);
  process.exit(1);
}

if (CHECK_ONLY) {
  console.log('\n--check: file tidak ditulis.');
  process.exit(0);
}

writeFileSync(MAP_PATH, `${JSON.stringify(out, null, 2)}\n`, 'utf8');
console.log(`\n✔ Ditulis: ${outKeys.length} id ke src/data/kotobaKanji.json`);
