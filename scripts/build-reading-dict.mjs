// Bangun kamus bacaan (kanji → kana) untuk furigana halaman baca.
//
// ⚠️ ATURAN PALING PENTING: JANGAN SALAH BACA.
// Furigana yang salah membuat pemain belajar hal yang salah, dan tidak ada yang
// menangkap. Lebih baik tidak ada furigana daripada furigana keliru.
//
// Dua bug yang ditemukan saat uji pertama dan cara mencegahnya:
//
//  1. `作(さく)った` — salah, seharusnya つくった.
//     Penyebab: JMdict punya entri kanji tunggal `作` dengan kana pertama さく
//     (onyomi). Padahal dalam kalimat, 作 di 作った dibaca つく.
//     → Kanji TUNGGAL hanya boleh dari sumber terkurasi (語彙 MNN + kotobaKanji).
//       JMdict hanya dipakai untuk gabungan 2+ kanji, yang bacaannya jauh lebih
//       stabil.
//
//  2. `何ですか(なんですか)` — salah, bacaan menempel ke kana.
//     Penyebab: ada entri kamus yang memuat kana (`何ですか`).
//     → Buang semua entri yang mengandung kana. Furigana hanya untuk blok kanji.
//
// Keluaran: src/data/readingDict.json  { "食べる": "たべる", ... }
import { readFileSync, writeFileSync } from 'node:fs';

const KANJI = /[\u4e00-\u9faf\u3400-\u4dbf\uf900-\ufaff々〆]/;
const KANA = /[\u3040-\u309f\u30a0-\u30ff]/;
const KANJI_RUN = /^[\u4e00-\u9faf\u3400-\u4dbf\uf900-\ufaff々〆]+$/;

const curated = new Map();   // dari sumber terkurasi — kanji tunggal & gabungan
const compound = new Map();  // dari JMdict — HANYA gabungan 2+ kanji

function clean(form, reading) {
  if (!form || !reading) return null;
  const f = String(form).trim();
  const r = String(reading).trim();
  if (!f || !r) return null;
  // bentuk harus SELURUHNYA kanji (tidak boleh ada kana/angka/tanda)
  if (!KANJI_RUN.test(f)) return null;
  if (f.length > 8) return null;
  // bacaan tidak boleh mengandung kanji
  if (KANJI.test(r)) return null;
  // bacaan tidak boleh kosong setelah dibersihkan
  if (!r.replace(/[・\s]/g, '')) return null;
  return [f, r];
}

// 1. 語彙 MNN — paling relevan (kata yang memang dipelajari di bab itu)
const cur = JSON.parse(readFileSync('src/data/curriculum.json', 'utf8'));
for (const ch of cur.chapters) {
  for (const w of ch.kotoba) {
    const c = clean(w.k, String(w.w).replace(/[〜～]/g, ''));
    if (c && !curated.has(c[0])) curated.set(c[0], c[1]);
  }
}
console.log('setelah 語彙 MNN:', curated.size);

// 2. kotobaKanji — terkurasi, boleh kanji tunggal
const kk = JSON.parse(readFileSync('src/data/kotobaKanji.json', 'utf8'));
for (const v of Object.values(kk)) {
  const c = clean(v.k, v.r);
  if (c && !curated.has(c[0])) curated.set(c[0], c[1]);
}
console.log('setelah kotobaKanji:', curated.size);

// 3. kanji.json — kanji tunggal yang memang diajarkan app ini.
//    ⚠️ Kunyomi ditulis dengan okurigana dalam kurung: `い(く)`, `おお(きい)`.
//    Bagian DI LUAR kurung = bacaan yang menempel di kanji. Bagian DALAM kurung =
//    okurigana yang sudah ada di teks. Jadi `い(く)` → bacaan kanji = い.
//
//    Tanpa ini, `行きます` tidak dapat furigana sama sekali (padahal 行 muncul
//    60× di kurikulum — kanji tersibuk). Dan kalau kurungnya dimasukkan utuh,
//    hasilnya `行(いく)きます` yang SALAH.
const kanjiData = JSON.parse(readFileSync('src/data/kanji.json', 'utf8'));
let fromKanji = 0;
for (const k of kanjiData) {
  if (!k.char || !KANJI_RUN.test(k.char)) continue;
  if (curated.has(k.char)) continue;
  const kun = String(k.kunyomi || '').split(/[、,]/)[0].trim();
  if (!kun) continue;
  // ambil bagian sebelum kurung: い(く) → い ; おお(きい) → おお
  const head = kun.split(/[（(]/)[0].trim();
  if (!head) continue;
  if (!/^[\u3040-\u309f\u30a0-\u30ff]+$/.test(head)) continue;
  curated.set(k.char, head);
  fromKanji += 1;
}
console.log('setelah kanji.json (kunyomi, okurigana dibuang):', curated.size, `(+${fromKanji})`);

// 4. JMdict — HANYA 2+ kanji
const jm = JSON.parse(readFileSync('.hermes/_jmdict.json', 'utf8'));
for (const w of jm.words) {
  if (!w.kanji?.length || !w.kana?.length) continue;
  const kana = w.kana[0].text;
  for (const kn of w.kanji) {
    const c = clean(kn.text, kana);
    if (!c) continue;
    if (c[0].length < 2) continue;           // ← kunci: jangan ambil kanji tunggal
    if (!compound.has(c[0])) compound.set(c[0], c[1]);
  }
}
console.log('setelah JMdict (2+ kanji):', compound.size);

// gabung: terkurasi menang
const dict = new Map(curated);
for (const [f, r] of compound) if (!dict.has(f)) dict.set(f, r);

// ---- verifikasi akhir ----
const problems = [];
for (const [f, r] of dict) {
  if (!KANJI_RUN.test(f)) problems.push(`bentuk bukan kanji murni: ${f}`);
  if (KANA.test(f)) problems.push(`bentuk ada kana: ${f}`);
  if (KANJI.test(r)) problems.push(`bacaan ada kanji: ${f}=${r}`);
}
if (problems.length) {
  console.error('MASALAH:');
  problems.slice(0, 10).forEach((p) => console.error('  ✗ ' + p));
  process.exit(1);
}

const out = Object.fromEntries([...dict.entries()].sort((a, b) => a[0].localeCompare(b[0])));
writeFileSync('src/data/readingDict.json', JSON.stringify(out, null, 0));

const single = [...dict.keys()].filter((f) => f.length === 1).length;
console.log('\nkamus akhir:', Object.keys(out).length, 'entri');
console.log('  kanji tunggal (hanya dari sumber terkurasi):', single);
console.log('  gabungan 2+ kanji:', Object.keys(out).length - single);
console.log('  ukuran:', (JSON.stringify(out).length / 1024).toFixed(1), 'KB');
