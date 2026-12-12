// Tambah soal JLPT v3.0 — lanjutan T7: paraphrase, sentence_composition, text_grammar.
//
// Alasan: setelah orthography & context_vocab ditambah, overlap turun
// 43,6% → 35,5%. Masih di atas target <25%. Tiga tipe ini menyumbang
// 12,1% + 7,2% + 6,8% = 26,1% dari total overlap.
//
// Target sesuai scope:
//   paraphrase           6 → 14  (+8)  → kita buat 14
//   sentence_composition 8 → 18  (+10) → kita buat 18
//   text_grammar         8 → 20  (+12) → kita buat 20
//
// Jalankan: node scripts/add-jlpt-variety2.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(ROOT, 'src/data/n5-exam.json');

// ── paraphrase: [id, kalimat asal, jawaban, d1, d2, d3, penjelasan]
const PARAPHRASE = [
  ['n5par_007', 'この へやは とても ひろいです。', 'この へやは おおきいです。', 'この へやは せまいです。', 'この へやは くらいです。', 'この へやは あたらしいです。', 'ひろい (luas) ≈ おおきい (besar). Lawannya せまい.'],
  ['n5par_008', 'あした がっこうへ いきません。', 'あしたは やすみです。', 'あしたは がっこうへ いきます。', 'あしたは べんきょうします。', 'あしたは しごとを します。', 'Tidak pergi ke sekolah = libur (やすみ).'],
  ['n5par_009', 'わたしは たなかさんに ほんを かりました。', 'たなかさんは わたしに ほんを かしました。', 'たなかさんは わたしに ほんを あげました。', 'わたしは たなかさんに ほんを あげました。', 'たなかさんは わたしに ほんを もらいました。', 'かりる (meminjam) dari sudut pemilik = かす (meminjamkan).'],
  ['n5par_010', 'きのうは とても さむかったです。', 'きのうは あまり あたたかくなかったです。', 'きのうは とても あつかったです。', 'きのうは すずしかったです。', 'きのうは あたたかかったです。', 'さむい (dingin) ≈ あたたかくない (tidak hangat).'],
  ['n5par_011', 'まいにち にほんごを べんきょうしています。', 'にほんごを べんきょうする ことが すきです。', 'にほんごを べんきょうした ことが ありません。', 'にほんごは あまり わかりません。', 'にほんごを べんきょうしません。', 'Kebiasaan setiap hari = kegiatan yang disukai/dilakukan rutin.'],
  ['n5par_012', 'この みせは やすくて おいしいです。', 'この みせは ねだんが ひくくて おいしいです。', 'この みせは たかくて おいしいです。', 'この みせは やすくて おいしくないです。', 'この みせは たかくて まずいです。', 'やすい (murah) = ねだんが ひくい (harga rendah).'],
  ['n5par_013', 'わたしは くるまを もっていません。', 'わたしの くるまは ありません。', 'わたしは くるまが すきです。', 'わたしは くるまを かいました。', 'わたしは くるまに のります。', 'もっていません = tidak memiliki.'],
  ['n5par_014', 'でんしゃの ほうが バスより はやいです。', 'バスは でんしゃほど はやくないです。', 'バスは でんしゃより はやいです。', 'でんしゃは バスほど はやいです。', 'でんしゃと バスは おなじです。', 'A のほうが B より = B は A ほど 〜ない.'],
];

// ── sentence_composition: [id, kalimat ★, pilihan (★ dulu), penjelasan]
const COMPOSITION = [
  ['n5cmp_009', 'わたしは あした ★ へ いきます。（かいもの／に／を／で）', 'かいもの', 'に', 'を', 'で', 'Tujuan + へ: かいものへ いきます.'],
  ['n5cmp_010', 'これは わたしの ★ です。（ほん／に／を／は）', 'ほん', 'に', 'を', 'は', 'Kata benda pemilik: わたしの ほんです.'],
  ['n5cmp_011', 'きのう ともだちと ★ を たべました。（すし／に／で／へ）', 'すし', 'に', 'で', 'へ', 'Objek + を: すしを たべました.'],
  ['n5cmp_012', 'あしたは ★ が あります。（テスト／を／に／で）', 'テスト', 'を', 'に', 'で', 'Subjek + が: テストが あります.'],
  ['n5cmp_013', 'わたしは まいにち ★ を のみます。（みず／に／が／と）', 'みず', 'に', 'が', 'と', 'Objek + を: みずを のみます.'],
  ['n5cmp_014', 'ここは わたしの ★ です。（がっこう／を／に／へ）', 'がっこう', 'を', 'に', 'へ', 'Predikat kata benda: わたしの がっこうです.'],
  ['n5cmp_015', 'でんしゃで ★ へ いきます。（えき／を／が／と）', 'えき', 'を', 'が', 'と', 'Tujuan + へ: えきへ いきます.'],
  ['n5cmp_016', 'この ケーキは ★ です。（おいしい／の／を／に）', 'おいしい', 'の', 'を', 'に', 'Kata sifat い sebagai predikat: おいしいです.'],
  ['n5cmp_017', 'わたしは あさ ★ を よみます。（しんぶん／に／で／へ）', 'しんぶん', 'に', 'で', 'へ', 'Objek + を: しんぶんを よみます.'],
  ['n5cmp_018', 'たなかさんは ★ です。（せんせい／の／を／に）', 'せんせい', 'の', 'を', 'に', 'Predikat kata benda: せんせいです.'],
];

// ── text_grammar: [id, passage, jawaban, d1, d2, d3, penjelasan]
const TEXT_GRAMMAR = [
  ['n5txt_009', 'わたしは まいにち ７じに おきます。（　　）、ごはんを たべます。', 'それから', 'しかし', 'でも', 'だから', 'Urutan kegiatan: bangun → lalu makan.'],
  ['n5txt_010', 'きょうは あめです。（　　）、でんしゃで いきます。', 'だから', 'しかし', 'そして', 'それから', 'Hujan → karena itu naik kereta.'],
  ['n5txt_011', 'この みせは ちいさいです。（　　）、とても おいしいです。', 'でも', 'だから', 'そして', 'それから', 'Kontras: kecil tapi enak.'],
  ['n5txt_012', 'あしたは にちようびです。（　　）、がっこうは やすみです。', 'だから', 'しかし', 'でも', 'それから', 'Minggu → karena itu sekolah libur.'],
  ['n5txt_013', 'わたしは えいがを みました。（　　）、ともだちと ごはんを たべました。', 'それから', 'だから', 'しかし', 'でも', 'Urutan: nonton → lalu makan.'],
  ['n5txt_014', 'たなかさんは とても べんきょうしました。（　　）、テストは むずかしかったです。', 'しかし', 'だから', 'そして', 'それから', 'Kontras: sudah belajar tapi ujian sulit.'],
  ['n5txt_015', 'わたしの かぞくは よにんです。（　　）、ちちと ははと あねと わたしです。', 'つまり', 'しかし', 'でも', 'だから', 'つまり = yaitu; merinci empat orang.'],
  ['n5txt_016', 'きのう こうえんへ いきました。（　　）、あまり ひろくありませんでした。', 'でも', 'だから', 'そして', 'それから', 'Kontras: pergi tapi tidak luas.'],
  ['n5txt_017', 'まいあさ おんがくを ききます。（　　）、コーヒーを のみます。', 'それから', 'しかし', 'でも', 'だから', 'Urutan: dengar musik → lalu minum kopi.'],
  ['n5txt_018', 'わたしは にほんごを べんきょうしています。（　　）、にほんへ いきたいです。', 'だから', 'しかし', 'でも', 'それから', 'Sebab-akibat: belajar → ingin ke Jepang.'],
  ['n5txt_019', 'この へやは しずかです。（　　）、すこし くらいです。', 'でも', 'だから', 'そして', 'それから', 'Kontras: tenang tapi agak gelap.'],
  ['n5txt_020', 'わたしは まいばん ほんを よみます。（　　）、すぐ ねます。', 'それから', 'しかし', 'でも', 'だから', 'Urutan: baca buku → lalu langsung tidur.'],
];

const P = (arr) => arr.map(([id, src, answer, ...rest]) => {
  const explanation = rest.pop();
  return {
    id,
    prompt: `「${src}」と おなじ いみは どれですか。`,
    options: [answer, ...rest],
    correctIndex: 0,
    answer,
    explanation,
  };
});

const C = (arr) => arr.map(([id, line, answer, ...rest]) => {
  const explanation = rest.pop();
  return {
    id,
    prompt: `つぎの ことばを ならべて ぶんを つくります。★ に はいる ものを えらんで ください。\n${line}`,
    options: [answer, ...rest],
    correctIndex: 0,
    answer,
    explanation,
  };
});

const T = (arr) => arr.map(([id, passage, answer, ...rest]) => {
  const explanation = rest.pop();
  return {
    id,
    passage,
    prompt: '（　　）に なにを いれますか。',
    options: [answer, ...rest],
    correctIndex: 0,
    answer,
    explanation,
  };
});

const existing = JSON.parse(readFileSync(FILE, 'utf8'));
const add = { paraphrase: P(PARAPHRASE), sentence_composition: C(COMPOSITION), text_grammar: T(TEXT_GRAMMAR) };

const problems = [];
for (const [type, items] of Object.entries(add)) {
  const oldIds = new Set((existing[type] || []).map((x) => x.id));
  const seen = new Set();
  for (const it of items) {
    if (oldIds.has(it.id)) problems.push(`${it.id}: id sudah ada`);
    if (seen.has(it.id)) problems.push(`${it.id}: id kembar`);
    seen.add(it.id);
    const opts = it.options;
    if (opts.length !== 4) problems.push(`${it.id}: opsi ${opts.length}`);
    if (new Set(opts).size !== 4) problems.push(`${it.id}: opsi kembar`);
    if (opts[it.correctIndex] !== it.answer) problems.push(`${it.id}: answer salah`);
    if (!it.explanation || it.explanation.length < 20) problems.push(`${it.id}: penjelasan pendek`);
    // text_grammar wajib punya passage dan rumpang
    if (type === 'text_grammar' && !String(it.passage).includes('（　　）')) problems.push(`${it.id}: passage tanpa rumpang`);
    // sentence_composition wajib punya ★ dan daftar pilihan dalam kurung
    if (type === 'sentence_composition' && !String(it.prompt).includes('★')) problems.push(`${it.id}: tanpa ★`);
  }
}

const merged = { ...existing };
for (const [type, items] of Object.entries(add)) merged[type] = [...(existing[type] || []), ...items];

for (const t of ['paraphrase', 'sentence_composition', 'text_grammar']) {
  console.log(`${t.padEnd(21)}: ${(existing[t] || []).length} → ${merged[t].length}`);
}

if (problems.length) {
  console.log('\n✖ MASALAH:');
  for (const p of [...new Set(problems)]) console.log('  -', p);
  process.exit(1);
}

if (process.argv.includes('--check')) {
  console.log('\n✔ Dry run bersih.');
  process.exit(0);
}

writeFileSync(FILE, JSON.stringify(merged, null, 2) + '\n');
console.log('\n✔ Ditulis ke src/data/n5-exam.json');
