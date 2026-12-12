import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { annotate, coverage, hasKanji } from "./furiganaText.js";

// Guard furigana — memastikan bacaan yang ditempel BENAR, bukan cuma ada.
//
// Kenapa ketat: furigana yang salah membuat pemain belajar bacaan yang salah,
// dan tidak ada yang menangkap. Tiga bug nyata yang pernah lolos dan sekarang
// dikunci di sini:
//   作(さく)った  → harusnya つくった (JMdict kanji tunggal pakai onyomi)
//   大(おおきい)きい → harusnya おお (kunyomi utuh + okurigana)
//   何ですか(なんですか) → bacaan menempel ke kana

const ROOT = process.cwd();
const dict = JSON.parse(readFileSync(join(ROOT, 'src/data/readingDict.json'), 'utf8'));
const cur = JSON.parse(readFileSync(join(ROOT, 'src/data/curriculum.json'), 'utf8'));

const render = (text) =>
  annotate(text, dict).map((s) => (s.r ? `${s.t}(${s.r})` : s.t)).join("");

test("bacaan tidak pernah menempel pada kana", () => {
  // `何ですか(なんですか)` salah: kurung harus tepat setelah blok kanji.
  const bad = [];
  for (const ch of cur.chapters) {
    const texts = [
      ...ch.bunpou.map((b) => b.text),
      ...ch.reibun.map((r) => r.text),
      ...ch.conversation.lines.map((l) => l.text),
    ];
    for (const t of texts) {
      for (const s of annotate(t, dict)) {
        if (s.r && /[\u3040-\u309f\u30a0-\u30ff]/.test(s.t)) {
          bad.push(`${t} → "${s.t}(${s.r})"`);
        }
      }
    }
  }
  assert.deepEqual(bad.slice(0, 10), []);
});

test("bacaan tidak mengandung kanji", () => {
  const bad = Object.entries(dict).filter(([, r]) => /[\u4e00-\u9faf々]/.test(r));
  assert.deepEqual(bad.slice(0, 5), []);
});

test("bentuk kamus seluruhnya kanji (tanpa kana)", () => {
  const bad = Object.keys(dict).filter((f) => /[\u3040-\u309f\u30a0-\u30ff]/.test(f));
  assert.deepEqual(bad.slice(0, 5), []);
});

test("kata yang sering muncul dapat furigana dengan bacaan benar", () => {
  // Dikunci manual: kalau salah satu berubah, ini menangkap regresi.
  const cases = [
    ["学生", "がくせい"],
    ["図書館", "としょかん"],
    ["北海道", "ほっかいどう"],
    ["九州", "きゅうしゅう"],
    ["仕事", "しごと"],
    ["雨", "あめ"],
    ["本", "ほん"],
    ["何", "なに"],
  ];
  for (const [word, reading] of cases) {
    const segs = annotate(word, dict);
    const hit = segs.find((s) => s.t === word && s.r);
    assert.ok(hit, `${word} tidak dapat furigana`);
    assert.equal(hit.r, reading, `${word} salah baca: ${hit.r} (harus ${reading})`);
  }
});

test("kalimat utuh menghasilkan furigana yang wajar", () => {
  assert.equal(render("学生じゃ ありません。"), "学生(がくせい)じゃ ありません。");
  assert.equal(render("図書館で 本を 読みます。"), "図書館(としょかん)で 本(ほん)を 読(よ)みます。");
});

test("kalimat tanpa kanji tidak berubah sama sekali", () => {
  const plain = "わたしは マイク・ミラーです。";
  assert.equal(render(plain), plain);
  assert.equal(hasKanji(plain), false);
});

test("cakupan furigana minimal 75% dari seluruh kanji kurikulum", () => {
  // Ambang bawah. Kalau turun drastis, berarti kamus rusak / ada yang salah buang.
  let tot = 0;
  let cov = 0;
  for (const ch of cur.chapters) {
    const texts = [
      ...ch.bunpou.map((b) => b.text),
      ...ch.reibun.map((r) => r.text),
      ...ch.conversation.lines.map((l) => l.text),
    ];
    for (const t of texts) {
      const c = coverage(t, dict);
      tot += c.kanjiTotal;
      cov += c.kanjiCovered;
    }
  }
  const pct = (cov / tot) * 100;
  assert.ok(pct >= 75, `cakupan furigana turun ke ${pct.toFixed(1)}% (minimal 75%)`);
});
