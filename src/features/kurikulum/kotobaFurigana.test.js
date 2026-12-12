import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { alignReading, joinReading, canFurigana } from "./kotobaFurigana.js";

// Guard furigana 語彙.
//
// BUG YANG DIKUNCI: halaman 語彙 dulu memakai algoritma kamus untuk menebak
// bacaan kanji. Hasilnya 224 dari 662 kata SALAH BACA, karena kamus memilih
// bacaan yang benar untuk kata berdiri sendiri, bukan untuk akhiran:
//
//   〜人  → ひと   (harusnya じん, akhiran kewarganegaraan)
//   〜君  → きみ   (harusnya くん, akhiran nama)
//   〜円  → まる   (harusnya えん)
//   〜分  → わ     (harusnya ふん)
//   〜時  → とき   (harusnya じ)
//   〜月  → つき   (harusnya がつ)
//
// Perbaikannya: jangan menebak. Data buku sudah menyimpan pasangan pasti
// { k: kanji, w: kana }, jadi bacaan tinggal DISELARASKAN. Kalau tidak bisa
// diselaraskan, tampilkan tanpa furigana — lebih baik kosong daripada salah.

const ROOT = process.cwd();
const cur = JSON.parse(readFileSync(join(ROOT, 'src/data/curriculum.json'), 'utf8'));

test('hasil selaraskan selalu sama dengan bacaan resmi buku', () => {
  const bad = [];
  for (const ch of cur.chapters) {
    for (const w of ch.kotoba) {
      if (!w.k) continue;
      const parts = alignReading(w.k, w.w);
      if (!parts) continue;                       // tanpa furigana: aman
      const gabung = joinReading(parts);
      if (gabung !== w.w) {
        bad.push(`bab ${ch.chapter} ${w.k} → "${gabung}" ≠ "${w.w}"`);
      }
    }
  }
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} kata salah baca`);
});

test('tidak ada satu pun kata yang salah baca (224 kasus lama)', () => {
  // angka ini yang paling penting: dulu 224/662 salah. Sekarang harus 0.
  let salah = 0;
  for (const ch of cur.chapters) {
    for (const w of ch.kotoba) {
      if (!w.k) continue;
      const parts = alignReading(w.k, w.w);
      if (!parts) continue;
      if (joinReading(parts) !== w.w) salah++;
    }
  }
  assert.equal(salah, 0);
});

test('kasus akhiran yang dulu salah sekarang benar', () => {
  const kasus = [
    ['〜人', '〜じん', 'じん'],
    ['〜君', '〜くん', 'くん'],
    ['〜円', '〜えん', 'えん'],
    ['〜分', '〜ふん', 'ふん'],
    ['〜時', '〜じ', 'じ'],
    ['〜月', '〜がつ', 'がつ'],
    ['あの人', 'あのひと', 'ひと'],
    ['皆さん', 'みなさん', 'みな'],
  ];
  for (const [k, w, harus] of kasus) {
    const parts = alignReading(k, w);
    assert.ok(parts, `${k} harus bisa diselaraskan`);
    assert.equal(joinReading(parts), w, `${k} harus terbaca ${w}`);
    const adaBacaan = parts.some((p) => p.r === harus);
    assert.ok(adaBacaan, `${k} harus memuat bacaan "${harus}", dapat: ${JSON.stringify(parts)}`);
  }
});

test('kata yang beda sama sekali tidak dipaksa diberi furigana', () => {
  // お手洗い dibaca トイレ — bukan bacaan kanjinya, jadi TIDAK BOLEH diberi
  // furigana (akan menyesatkan). Harus kembali null.
  assert.equal(alignReading('お手洗い', 'トイレ'), null);
  // 1日 = ついたち: angka tidak bisa diselaraskan posisional
  assert.equal(alignReading('1日', 'ついたち'), null);
  assert.equal(canFurigana('お手洗い', 'トイレ'), false);
});

test('mayoritas kosakata berkanji tetap dapat furigana', () => {
  let bisa = 0;
  let total = 0;
  for (const ch of cur.chapters) {
    for (const w of ch.kotoba) {
      if (!w.k) continue;
      total++;
      if (canFurigana(w.k, w.w)) bisa++;
    }
  }
  // 623/662 = 94%. Kalau turun jauh, ada yang rusak.
  const persen = (bisa / total) * 100;
  assert.ok(persen > 90, `cakupan furigana turun ke ${persen.toFixed(1)}% (${bisa}/${total})`);
});

test('kata tanpa kanji tidak perlu furigana', () => {
  const parts = alignReading(null, 'わたし');
  assert.equal(parts, null);
  // kana semua → tidak ada yang perlu dibaca
  const kanaOnly = alignReading('わたし', 'わたし');
  assert.deepEqual(kanaOnly, [{ t: 'わたし', r: null }]);
});
