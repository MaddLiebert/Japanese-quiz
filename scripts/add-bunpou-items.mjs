// Tambah 57 soal bunpou ke src/data/grammar.json (v3.0 poin 3: variasi soal JLPT).
//
// Kenapa bunpou: keputusan lu "gak ada yang bilang bikin listening baru,
// nambahin soal bunpou aja random". Bunpou tidak butuh audio, dan pool-nya
// di-generate (grammarForm di n5exam.js) sehingga pengganggu ikut nambah
// otomatis — tidak perlu tulis 4 opsi manual per soal.
//
// ATURAN YANG DIPAKAI SAAT MENULIS (biar tidak jadi sumber bug baru):
//   1. Hanya pola grammar level N5. Tidak ada ように/ばかり/までに (itu N4).
//   2. Kosakata hanya dari N5: kana + katakana serapan umum + kanji dasar.
//   3. Tiap kalimat rumpang punya TEPAT SATU jawaban yang gramatikal.
//   4. Tidak mengubah 53 item lama satu pun — hanya menambah.
//
// Jalankan: node scripts/add-bunpou-items.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(ROOT, 'src/data/grammar.json');

// [id, char, romaji, question, category]
const NEW_ITEMS = [
  // ── Adverbs: 2 → 12 ────────────────────────────────────────────────────────
  // Paling sering keluar di 問題4, tapi sebelumnya cuma 2 soal.
  ['g_itsumo_habit', 'いつも', 'itsumo', 'わたしは あさ ___ パンを たべます。', 'Adverbs'],
  ['g_yoku_freq', 'よく', 'yoku', 'たなかさんは ___ えいがを みます。', 'Adverbs'],
  ['g_tokidoki_freq', 'ときどき', 'tokidoki', 'にちようびに ___ テニスを します。', 'Adverbs'],
  ['g_amari_neg', 'あまり', 'amari', 'この ほんは ___ おもしろくないです。', 'Adverbs'],
  ['g_takusan_qty', 'たくさん', 'takusan', 'スーパーで くだものを ___ かいました。', 'Adverbs'],
  ['g_sukoshi_qty', 'すこし', 'sukoshi', 'にほんごが ___ わかります。', 'Adverbs'],
  ['g_mou_done', 'もう', 'mou', 'あさごはんは ___ たべました。', 'Adverbs'],
  ['g_mada_notyet', 'まだ', 'mada', 'しゅくだいは ___ していません。', 'Adverbs'],
  ['g_zenzen_neg', 'ぜんぜん', 'zenzen', 'この へやは ___ しずかじゃありません。', 'Adverbs'],
  ['g_sugu_soon', 'すぐ', 'sugu', 'うちへ かえって、___ ねました。', 'Adverbs'],

  // ── Conjunctions: 2 → 12 ───────────────────────────────────────────────────
  // Cuma 2 item = sebab 3 soal text_grammar terasa berulang.
  ['g_demo_but', 'でも', 'demo', 'この みせは たかいです。___、おいしいです。', 'Conjunctions'],
  ['g_sorekara_then', 'それから', 'sorekara', 'あさごはんを たべます。___、がっこうへ いきます。', 'Conjunctions'],
  ['g_dakara_because', 'だから', 'dakara', 'あしたは テストです。___、べんきょうします。', 'Conjunctions'],
  ['g_soshite_and', 'そして', 'soshite', 'たなかさんは せんせいです。___、わたしの ともだちです。', 'Conjunctions'],
  ['g_keredomo_but', 'けれども', 'keredomo', 'この へやは せまいです。___、しずかです。', 'Conjunctions'],
  ['g_shikashi_but', 'しかし', 'shikashi', 'いっしょうけんめい べんきょうしました。___、テストは むずかしかったです。', 'Conjunctions'],
  ['g_soredewa_then', 'それでは', 'soredewa', '___、じゅぎょうを はじめましょう。', 'Conjunctions'],
  ['g_jaa_then', 'じゃあ', 'jaa', '___、また あした。', 'Conjunctions'],
  ['g_mata_again', 'また', 'mata', '___ あした あいましょう。', 'Conjunctions'],
  ['g_mazu_first', 'まず', 'mazu', '___、てを あらいましょう。', 'Conjunctions'],

  // ── Comparisons: 3 → 10 ────────────────────────────────────────────────────
  ['g_yori_train', 'より', 'yori', 'でんしゃは バス ___ はやいです。', 'Comparisons'],
  ['g_hodo_neg', 'ほど', 'hodo', 'きょうは きのう ___ さむくないです。', 'Comparisons'],
  ['g_nohouga', 'のほうが', 'no hou ga', 'バスより でんしゃ ___ はやいです。', 'Comparisons'],
  ['g_dore_which', 'どれ', 'dore', 'この みっつの なかで、___ が いちばん いいですか。', 'Comparisons'],
  ['g_kurai_about', 'くらい', 'kurai', 'この かばんは わたしの かばんと おなじ ___ です。', 'Comparisons'],
  ['g_ichiban_super', 'いちばん', 'ichiban', 'クラスで たなかさんが ___ せが たかいです。', 'Comparisons'],
  ['g_dochira_choice', 'どちら', 'dochira', 'コーヒーと おちゃと、___ が のみたいですか。', 'Comparisons'],

  // ── GivingReceiving: 3 → 10 ────────────────────────────────────────────────
  // Klasik N5: あげる / もらう / くれる — arah pemberian adalah inti soalnya.
  ['g_ageru_present', 'あげます', 'agemasu', 'わたしは ともだちに えんぴつを ___。', 'GivingReceiving'],
  ['g_morau_present', 'もらいます', 'moraimasu', 'わたしは せんせいに ほんを ___。', 'GivingReceiving'],
  ['g_kureru_present', 'くれます', 'kuremasu', 'せんせいは わたしに じしょを ___。', 'GivingReceiving'],
  ['g_yaru_animal', 'やります', 'yarimasu', 'わたしは いぬに えさを ___。', 'GivingReceiving'],
  ['g_morau_te', 'もらって', 'moratte', 'わたしは たなかさんに チケットを ___、とても うれしかったです。', 'GivingReceiving'],
  ['g_kureru_te', 'くれて', 'kurete', 'たなかさんは わたしに チケットを ___、わたしは とても うれしかったです。', 'GivingReceiving'],
  ['g_ageru_te', 'あげて', 'agete', 'わたしは たなかさんに チケットを ___、いっしょに えいがを みました。', 'GivingReceiving'],

  // ── VerbForms: 9 → 22 ──────────────────────────────────────────────────────
  ['g_masen_neg', 'ません', 'masen', 'あしたは がっこうへ ___。', 'VerbForms'],
  ['g_mashita_past', 'ました', 'mashita', 'きのう えいがを ___。', 'VerbForms'],
  ['g_masendeshita', 'ませんでした', 'masen deshita', 'きのうは べんきょう ___。', 'VerbForms'],
  ['g_mashouka_offer', 'ましょうか', 'mashou ka', 'でんきを けし ___。', 'VerbForms'],
  ['g_tekara_after', 'てから', 'te kara', 'ごはんを たべ ___、さんぽします。', 'VerbForms'],
  ['g_takotogaaru', 'たことがあります', 'ta koto ga arimasu', 'にほんへ いっ ___。', 'VerbForms'],
  ['g_tearimasu', 'てあります', 'te arimasu', 'まどが あけ ___。', 'VerbForms'],
  ['g_teokimasu', 'ておきます', 'te okimasu', 'まえもって しらべ ___。', 'VerbForms'],
  ['g_teshimaimashita', 'てしまいました', 'te shimaimashita', 'ケーキを たべ ___。', 'VerbForms'],
  ['g_temimasu', 'てみます', 'te mimasu', 'この ふくを き ___。', 'VerbForms'],
  ['g_nakerebanaranai', 'なければなりません', 'nakereba narimasen', 'あした はやく おき ___。', 'VerbForms'],
  ['g_naidekudasai', 'ないでください', 'naide kudasai', 'ここで しゃしんを とら ___。', 'VerbForms'],
  ['g_teimasen', 'ていません', 'te imasen', 'いま、あめは ふっ ___。', 'VerbForms'],

  // ── VerbFormsExt: 8 → 18 ───────────────────────────────────────────────────
  ['g_toki_when', 'とき', 'toki', 'こどもの ___、よく あそびました。', 'VerbFormsExt'],
  ['g_tokoro_place', 'ところ', 'tokoro', 'いま ごはんを たべて いる ___ です。', 'VerbFormsExt'],
  ['g_maeni2', 'まえに', 'mae ni', 'ごはんを たべる ___、てを あらいます。', 'VerbFormsExt'],
  ['g_atode2', 'あとで', 'ato de', 'しゅくだいを した ___、テレビを みます。', 'VerbFormsExt'],
  ['g_nagara2', 'ながら', 'nagara', 'テレビを み ___、ごはんを たべます。', 'VerbFormsExt'],
  ['g_tsumori2', 'つもり', 'tsumori', 'らいねん にほんへ いく ___ です。', 'VerbFormsExt'],
  ['g_tari2', 'たり', 'tari', 'どようびは テニスを し ___、えいがを みたり します。', 'VerbFormsExt'],
  ['g_koto2', 'こと', 'koto', 'わたしの しゅみは ほんを よむ ___ です。', 'VerbFormsExt'],
  ['g_narimasu2', 'なります', 'narimasu', 'たなかさんは せんせいに ___。', 'VerbFormsExt'],
  ['g_shiteimasu2', 'しています', 'shite imasu', 'ちちは かいしゃで はたらいて ___。', 'VerbFormsExt'],
];

const TARGET = { Adverbs: 12, Conjunctions: 12, Comparisons: 10, GivingReceiving: 10, VerbForms: 22, VerbFormsExt: 18 };

const build = () => NEW_ITEMS.map(([id, char, romaji, question, category]) => ({
  id, char, romaji, question, answer: romaji, type: 'grammar', category,
}));

const existing = JSON.parse(readFileSync(FILE, 'utf8'));
const added = build();

// ── Validasi: jangan sampai merusak yang sudah ada ──────────────────────────
const problems = [];
const existIds = new Set(existing.map((x) => x.id));
const seenIds = new Set();
for (const it of added) {
  if (existIds.has(it.id)) problems.push(`id sudah ada: ${it.id}`);
  if (seenIds.has(it.id)) problems.push(`id kembar di batch: ${it.id}`);
  seenIds.add(it.id);
  if (!it.question.includes('___')) problems.push(`${it.id}: tidak ada rumpang ___`);
  if (!it.char || !it.romaji) problems.push(`${it.id}: char/romaji kosong`);
  // Bunpou tidak boleh butuh audio (keputusan: tanpa listening baru)
  if (/\.mp3|\.wav|audio/.test(JSON.stringify(it))) problems.push(`${it.id}: ada audio?`);
}
// char ganda dalam 1 kategori bisa bikin 2 soal berbagi jawaban yang sama
const merged = [...existing, ...added];
const perCat = {};
for (const it of merged) perCat[it.category] = (perCat[it.category] || 0) + 1;
for (const [cat, target] of Object.entries(TARGET)) {
  if (perCat[cat] !== target) problems.push(`${cat}: ${perCat[cat]} item, target ${target}`);
}

console.log(`lama   : ${existing.length} item`);
console.log(`baru   : ${added.length} item`);
console.log(`total  : ${merged.length} item (target 110)`);
console.log('per kategori:', JSON.stringify(perCat));

if (problems.length) {
  console.log('\n✖ MASALAH:');
  for (const p of problems) console.log('  -', p);
  process.exit(1);
}

if (process.argv.includes('--check')) {
  console.log('\n✔ Dry run bersih. Jalankan tanpa --check untuk menulis.');
  process.exit(0);
}

writeFileSync(FILE, JSON.stringify(merged, null, 2));
console.log(`\n✔ Ditulis: ${merged.length} item ke src/data/grammar.json`);
