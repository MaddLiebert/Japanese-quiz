import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Guard polaritas 文型 — positif / negatif dipisah di data DAN di UI.
//
// BUG YANG DIKUNCI: buku MNN menulis 文型 sebagai daftar biasa (1..4) tanpa
// mengelompokkan positif / negatif. Halaman baca menampilkannya apa adanya,
// jadi bentuk negatif (じゃ ありません, ません, ないでください) tercampur dengan
// yang positif — pemain tidak tahu mana yang negatif, dan bab yang memang
// mengajarkan bentuk negatif (17: tiga-tiganya negatif) terlihat sama saja.
//
// Aturan yang dijaga:
//   1. Tiap 文型 punya `polarity` = 'positif' | 'negatif' (tidak ada yang null).
//   2. Bab yang bukunya TIDAK punya bentuk negatif (3, 7, 11, 16, 24) tidak
//      boleh diberi pola negatif — permintaan user: jangan ditambahkan.
//   3. Pola negatif turunan 例文 harus potongan PERSIS dari 例文 bab itu.
//   4. UI benar-benar memisah jadi dua blok 肯定 / 否定.

const ROOT = process.cwd();
const CUR = JSON.parse(readFileSync(join(ROOT, "src/data/curriculum.json"), "utf8"));
const READER = readFileSync(join(ROOT, "src/features/kurikulum/ChapterReader.jsx"), "utf8");

const chapters = CUR.chapters;

// Penanda bentuk negatif yang lazim di N5. Dipakai untuk memastikan item yang
// ditandai 'negatif' memang negatif, dan yang 'positif' tidak.
const NEG = /(ません|ませんでした|じゃ\s*ありません|では\s*ありません|じゃない|ではない|くない|くなかった|くありません|ありません|いません|なかった|ないで|なければ|なくて|ないです|ない[。？]|ない$|たくない|ない\s|ないと|ない\s*とき)/;

test("tiap 文型 punya polarity positif atau negatif", () => {
  const bad = [];
  for (const c of chapters) {
    for (const b of c.bunpou) {
      if (b.polarity !== "positif" && b.polarity !== "negatif") {
        bad.push(`bab ${c.chapter} 文型 ${b.no}: polarity "${b.polarity}"`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test("item bertanda negatif memang memuat bentuk negatif", () => {
  const bad = [];
  for (const c of chapters) {
    for (const b of c.bunpou) {
      if (b.polarity === "negatif" && !NEG.test(b.text)) {
        bad.push(`bab ${c.chapter} ${b.no}: "${b.text}" ditandai negatif tapi tidak ada bentuk negatif`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test("item positif tidak memuat bentuk negatif", () => {
  const bad = [];
  for (const c of chapters) {
    for (const b of c.bunpou) {
      if (b.polarity === "positif" && NEG.test(b.text)) {
        bad.push(`bab ${c.chapter} ${b.no}: "${b.text}" positif tapi memuat bentuk negatif`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test("bab tanpa bentuk negatif di buku tidak diberi pola negatif", () => {
  // 3 (koko/soko), 7 (dougu de), 11 (hitotsu), 16 (te, te), 24 (te agemasu):
  // 文型 dan 例文-nya positif semua → tidak boleh ada entri negatif karangan.
  const tanpaNeg = [3, 7, 11, 16, 24];
  const bad = [];
  for (const n of tanpaNeg) {
    const c = chapters.find((x) => x.chapter === n);
    const neg = c.bunpou.filter((b) => b.polarity === "negatif");
    if (neg.length) bad.push(`bab ${n}: ${neg.map((b) => b.text).join(", ")}`);
  }
  assert.deepEqual(bad, []);
});

test("bab yang mengajarkan bentuk negatif punya minimal satu pola negatif", () => {
  // 1 (じゃ ありません), 17 (tiga-tiganya), 25 (出かけません) ada di 文型 buku.
  const wajib = [1, 17, 25];
  const bad = wajib.filter(
    (n) => !chapters.find((x) => x.chapter === n).bunpou.some((b) => b.polarity === "negatif"),
  );
  assert.deepEqual(bad, []);
});

test("pola negatif turunan 例文 adalah potongan persis 例文 bab itu", () => {
  const bad = [];
  for (const c of chapters) {
    for (const b of c.bunpou) {
      if (b.source !== "reibun") continue;
      const asal = c.reibun.find((r) => r.no === b.ref);
      if (!asal) { bad.push(`bab ${c.chapter} ${b.no}: 例文 ${b.ref} tidak ada`); continue; }
      if (!asal.text.includes(b.text)) {
        bad.push(`bab ${c.chapter} ${b.no}: "${b.text}" bukan potongan 例文 ${b.ref}`);
      }
      if (b.polarity !== "negatif") bad.push(`bab ${c.chapter} ${b.no}: turunan 例文 harus negatif`);
    }
  }
  assert.deepEqual(bad, []);
});

test("nomor 文型 dalam satu bab tidak kembar", () => {
  const bad = [];
  for (const c of chapters) {
    const nos = c.bunpou.map((b) => b.no);
    const dup = nos.filter((n, i) => nos.indexOf(n) !== i);
    if (dup.length) bad.push(`bab ${c.chapter}: ${[...new Set(dup)].join(", ")}`);
  }
  assert.deepEqual(bad, []);
});

test("semua pola (termasuk turunan negatif) punya kunci penjelasan", () => {
  const bad = [];
  for (const c of chapters) {
    for (const b of c.bunpou) {
      if (!b.note) bad.push(`bab ${c.chapter} ${b.no}`);
    }
  }
  assert.deepEqual(bad, []);
});

// ── UI ───────────────────────────────────────────────────────────────────────

test("BunpouTab memisah pola positif dan negatif", () => {
  assert.ok(/polarity\s*!==\s*["']negatif["']/.test(READER), "harus memfilter positif");
  assert.ok(/polarity\s*===\s*["']negatif["']/.test(READER), "harus memfilter negatif");
  assert.ok(/PolarityHeader/.test(READER), "harus ada kepala kelompok 肯定/否定");
});

test("label 肯定 / 否定 punya versi Indonesia dan Inggris", () => {
  assert.ok(READER.includes("肯定"), "label 肯定 hilang");
  assert.ok(READER.includes("否定"), "label 否定 hilang");
  assert.ok(/isId \? "Positif" : "Positive"|isId\s*\?\s*"Positif"\s*:\s*"Positive"/.test(READER),
    "label Positif/Positive harus ikut bahasa");
  assert.ok(/isId \? "Negatif" : "Negative"|isId\s*\?\s*"Negatif"\s*:\s*"Negative"/.test(READER),
    "label Negatif/Negative harus ikut bahasa");
});

test("blok negatif hanya dirender kalau ada isinya", () => {
  // bab 3/7/11/16/24 tidak punya negatif → blok 否定 tidak boleh muncul kosong
  assert.ok(/negatif\.length > 0 &&/.test(READER), "blok negatif harus kondisional");
});

test("pola turunan 例文 diberi penanda asal, bukan diklaim dari buku", () => {
  assert.ok(/source === "reibun"/.test(READER), "harus ada penanda source === 'reibun'");
  assert.ok(/例文 \{b\.ref\}/.test(READER), "harus menampilkan nomor 例文 asal");
});
