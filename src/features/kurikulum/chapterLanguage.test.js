import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Guard kelengkapan bahasa di halaman baca /kurikulum/:chapter.
//
// BUG YANG DIKUNCI (dilaporkan user lewat screenshot):
//   - halaman 語彙 menampilkan arti Indonesia walau bahasa = Inggris
//   - label tab tetap "Pola / Contoh / Percakapan / Kosakata"
//   - subtitle judul bab selalu Indonesia ("Perkenalan Diri")
//   - judul bab 22 malah bahasa Indonesia di field `title`
//
// Pola bugnya sama seperti penjelasan pola sebelumnya: satu field hanya punya
// versi Indonesia, dan UI memakainya untuk kedua bahasa.

const ROOT = process.cwd();
const cur = JSON.parse(readFileSync(join(ROOT, 'src/data/curriculum.json'), 'utf8'));
const readerSrc = readFileSync(join(ROOT, 'src/features/kurikulum/ChapterReader.jsx'), 'utf8');

test('setiap kosakata punya arti Indonesia DAN Inggris', () => {
  const bad = [];
  for (const ch of cur.chapters) {
    for (const w of ch.kotoba) {
      if (!w.m?.trim()) bad.push(`bab ${ch.chapter} ${w.w}: m kosong`);
      if (!w.en?.trim()) bad.push(`bab ${ch.chapter} ${w.w}: en kosong`);
    }
  }
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} kosakata tidak lengkap`);
});

test('tab 語彙 merender arti sesuai bahasa', () => {
  // regresi: dulu `{w.m}` langsung, jadi bahasa Inggris tetap dapat Indonesia
  assert.ok(/isId\s*\?\s*w\.m\s*:\s*w\.en/.test(readerSrc),
    'KotobaTab harus memakai `isId ? w.m : w.en`');
  assert.ok(!/<p className="text-\[11px\] text-sumi\/70 mt-0\.5">\{w\.m\}<\/p>/.test(readerSrc),
    'KotobaTab tidak boleh render {w.m} tanpa cek bahasa');
});

test('setiap bab punya judul Indonesia DAN Inggris', () => {
  const bad = [];
  for (const ch of cur.chapters) {
    if (!ch.title_id?.trim()) bad.push(`bab ${ch.chapter}: title_id kosong`);
    if (!ch.title_en?.trim()) bad.push(`bab ${ch.chapter}: title_en kosong`);
  }
  assert.deepEqual(bad, [], `${bad.length} bab tanpa judul dwibahasa`);
});

test('field title (judul utama) tidak berisi kata Indonesia', () => {
  const KATA_ID = /\b(kata|benda|klausa|kalimat|bentuk|sifat|kerja|tanya|perintah)\b/i;
  const bad = cur.chapters.filter((ch) => KATA_ID.test(ch.title)).map((ch) => `bab ${ch.chapter}: ${ch.title}`);
  assert.deepEqual(bad, []);
});

test('label tab punya versi Inggris', () => {
  // cari definisi TABS dan pastikan tiap entri punya sub_en
  const m = readerSrc.match(/const TABS = \[([\s\S]*?)\];/);
  assert.ok(m, 'definisi TABS tidak ditemukan');
  const body = m[1];
  const jumlahSub = (body.match(/sub:/g) || []).length;
  const jumlahSubEn = (body.match(/sub_en:/g) || []).length;
  assert.equal(jumlahSubEn, jumlahSub, `TABS punya ${jumlahSub} sub tapi ${jumlahSubEn} sub_en`);
  assert.ok(/language === "id" \? t\.sub : t\.sub_en/.test(readerSrc),
    'render tab harus memilih t.sub / t.sub_en sesuai bahasa');
});

test('subtitle judul mengikuti bahasa', () => {
  assert.ok(/language === "id" \? chapter\.title_id : chapter\.title_en/.test(readerSrc),
    'subtitle judul harus memilih title_id / title_en');
});
