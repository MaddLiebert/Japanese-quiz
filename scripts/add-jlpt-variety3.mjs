// Tambah soal JLPT v3.0 — lanjutan T7: reading_short, reading_mid, info_retrieval.
//
// Ini gelombang terakhir target scope §"Target baru":
//   reading_short  5 → 10  (+5)
//   reading_mid    3 → 8   (+5)
//   info_retrieval 2 → 6   (+4)
//
// CATATAN PENTING: reading_mid memakai notasi furigana `大学[だいがく]`.
// Itu konvensi yang sudah dipakai 3 item lama — WAJIB diikuti, kalau tidak
// tampilan bacaan akan rusak / tidak konsisten.
//
// Jalankan: node scripts/add-jlpt-variety3.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(ROOT, 'src/data/n5-exam.json');

// ── reading_short: [id, passage, prompt, jawaban, d1, d2, d3, penjelasan]
const READING_SHORT = [
  ['n5rs_006', 'わたしの あねは びょういんで はたらいて います。かんごしです。まいにち とても いそがしいです。でも、しごとが すきです。', 'あねは どんな しごとを して いますか。', 'かんごしです。', 'せんせいです。', 'えきいんです。', 'コックです。', 'Teks: びょういんで はたらいて います。かんごしです.'],
  ['n5rs_007', 'きょうは とても さむいです。ゆきが ふって います。わたしは うちで コーヒーを のんで、ほんを よみます。', 'きょう わたしは なにを しますか。', 'うちで ほんを よみます。', 'そとで あそびます。', 'こうえんへ いきます。', 'かいものに いきます。', 'Teks: うちで コーヒーを のんで、ほんを よみます.'],
  ['n5rs_008', 'わたしは まいばん １１じに ねます。あさは ６じに おきます。だから いつも げんきです。', 'わたしは まいばん なんじに ねますか。', '１１じに ねます。', '６じに ねます。', '１０じに ねます。', '１２じに ねます。', 'Teks: まいばん １１じに ねます.'],
  ['n5rs_009', 'わたしの ちちは くるまの かいしゃで はたらいて います。ちちは くるまが とても すきです。やすみの ひは いつも くるまを あらいます。', 'ちちは やすみの ひに なにを しますか。', 'くるまを あらいます。', 'くるまを うります。', 'くるまに のります。', 'くるまを かいます。', 'Teks: やすみの ひは いつも くるまを あらいます.'],
  ['n5rs_010', 'あした わたしは ともだちと えいがを みに いきます。えいがは ３じから です。えきで ２じはんに あいます。', 'わたしは なんじに えきで あいますか。', '２じはんに あいます。', '３じに あいます。', '２じに あいます。', '４じはんに あいます。', 'Teks: えきで ２じはんに あいます.'],
];

// ── reading_mid: WAJIB pakai notasi furigana 漢字[かんじ]
const READING_MID = [
  ['n5rm_004', 'わたしは 毎朝[まいあさ] ６時[じ]に 起[お]きます。まず 顔[かお]を 洗[あら]って、それから 朝[あさ]ごはんを 食[た]べます。朝[あさ]ごはんは パンと 牛乳[ぎゅうにゅう]です。７時[じ]半[はん]に 家[いえ]を 出[で]て、８時[じ]に 会社[かいしゃ]に 着[つ]きます。会社[かいしゃ]では ９時[じ]から ５時[じ]まで 働[はたら]きます。', 'わたしは 朝[あさ]ごはんに なにを 食[た]べますか。', 'パンと 牛乳[ぎゅうにゅう]', 'ごはんと みそ汁[しる]', 'たまごと お茶[ちゃ]', 'くだものと パン', 'Teks: 朝ごはんは パンと 牛乳です.'],
  ['n5rm_005', 'わたしの 町[まち]には 大[おお]きい 公園[こうえん]が あります。公園[こうえん]の 中[なか]に 小[ちい]さい 池[いけ]が あって、魚[さかな]が たくさん います。日曜日[にちようび]は 子[こ]どもと 一緒[いっしょ]に 公園[こうえん]へ 行[い]きます。子[こ]どもは 池[いけ]の そばで 遊[あそ]びます。', '公園[こうえん]の 池[いけ]に なにが いますか。', '魚[さかな]が います。', '鳥[とり]が います。', '犬[いぬ]が います。', '虫[むし]が います。', 'Teks: 池が あって、魚が たくさん います.'],
  ['n5rm_006', 'せんしゅう わたしは 初[はじ]めて 日本[にほん]の 映画[えいが]を 見[み]ました。日本語[にほんご]の 音[おと]は とても きれいでした。でも、速[はや]くて あまり わかりませんでした。次[つぎ]は 字幕[じまく]を 見[み]ながら 見[み]たいです。', '映画[えいが]は どうでしたか。', '音[おと]は きれいでしたが、あまり わかりませんでした。', 'とても よく わかりました。', 'つまらなかったです。', '日本語[にほんご]では ありませんでした。', 'Teks: 音は きれいでした。でも、速くて あまり わかりませんでした.'],
  ['n5rm_007', 'わたしは スーパーで アルバイトを して います。時間[じかん]は 夕方[ゆうがた]５時[じ]から ９時[じ]まで です。仕事[しごと]は 品物[しなもの]を 棚[たな]に 並[なら]べることです。大変[たいへん]ですが、店[みせ]の 人[ひと]は みんな 親切[しんせつ]です。', 'わたしの アルバイトは なんじから なんじまでですか。', '５時[じ]から ９時[じ]まで', '９時[じ]から ５時[じ]まで', '５時[じ]から ７時[じ]まで', '６時[じ]から ９時[じ]まで', 'Teks: 夕方５時から ９時まで です.'],
  ['n5rm_008', '日本[にほん]の 家[いえ]には 玄関[げんかん]が あります。玄関[げんかん]で くつを 脱[ぬ]ぎます。それから 部屋[へや]に 入[はい]ります。部屋[へや]の 中[なか]では くつを はきません。わたしの 国[くに]では くつを はいたまま 家[いえ]に 入[はい]りますから、少[すこ]し 変[へん]だと 思[おも]いました。', '日本[にほん]の 家[いえ]では どう しますか。', '玄関[げんかん]で くつを 脱[ぬ]ぎます。', '部屋[へや]で くつを はきます。', '玄関[げんかん]で ごはんを 食[た]べます。', 'くつを はいたまま 入[はい]ります。', 'Teks: 玄関で くつを 脱ぎます.'],
];

// ── info_retrieval: [id, passage, prompt, jawaban, d1, d2, d3, penjelasan]
const INFO = [
  ['n5inf_003', '【としょかんの おしらせ】\n・月よう日〜金よう日：９じ〜１９じ\n・土よう日・日よう日：１０じ〜１７じ\n・月よう日は やすみです\n・本は ５さつまで かりられます', 'どよう日に としょかんへ いけますか。', 'はい、１０じから １７じまで いけます。', 'いいえ、やすみです。', 'はい、９じから １９じまで いけます。', 'いいえ、あさだけです。', 'Tabel: 土よう日は １０じ〜１７じ.'],
  ['n5inf_004', '【バスの おしらせ】\n・えき → びょういん：３０ぷん\n・えき → だいがく：４５ぷん\n・えき → くうこう：９０ぷん\n・きっぷは バスの 中で かいます', 'えきから だいがくまで なんぷん かかりますか。', '４５ぷん', '３０ぷん', '９０ぷん', '１５ぷん', 'Tabel: えき → だいがく：４５ぷん.'],
  ['n5inf_005', '【クラブの おしらせ】\n・かいかつ：火よう日と 木よう日\n・じかん：１８じ〜２０じ\n・ばしょ：たいいくかん\n・もちもの：うわぐつと タオル', 'なにを もって いきますか。', 'うわぐつと タオル', 'ほんと えんぴつ', 'おべんとうと おちゃ', 'きっぷと かさ', 'Tabel: もちもの：うわぐつと タオル.'],
  ['n5inf_006', '【みせの おしらせ】\n・くだもの：やすくて おいしいです\n・やさい：まいにち あたらしいです\n・たまご：１０こで ２００円\n・おかし：３つで ５００円', 'たまごは いくらですか。', '１０こで ２００円', '３つで ５００円', '１０こで ５００円', '１こで ２００円', 'Tabel: たまご：１０こで ２００円.'],
];

const R = (arr) => arr.map(([id, passage, prompt, answer, ...rest]) => {
  const explanation = rest.pop();
  return { id, passage, prompt, options: [answer, ...rest], correctIndex: 0, answer, explanation };
});

const existing = JSON.parse(readFileSync(FILE, 'utf8'));
const add = {
  reading_short: R(READING_SHORT),
  reading_mid: R(READING_MID),
  info_retrieval: R(INFO),
};

const problems = [];
for (const [type, items] of Object.entries(add)) {
  const oldIds = new Set((existing[type] || []).map((x) => x.id));
  const oldPassages = new Set((existing[type] || []).map((x) => String(x.passage).replace(/\s+/g, '')));
  const seen = new Set();
  for (const it of items) {
    if (oldIds.has(it.id)) problems.push(`${it.id}: id sudah ada`);
    if (seen.has(it.id)) problems.push(`${it.id}: id kembar`);
    seen.add(it.id);
    if (oldPassages.has(String(it.passage).replace(/\s+/g, ''))) problems.push(`${it.id}: passage sama dengan item lama`);
    if (it.options.length !== 4) problems.push(`${it.id}: opsi ${it.options.length}`);
    if (new Set(it.options).size !== 4) problems.push(`${it.id}: opsi kembar`);
    if (it.options[it.correctIndex] !== it.answer) problems.push(`${it.id}: answer salah`);
    if (!it.explanation || it.explanation.length < 15) problems.push(`${it.id}: penjelasan pendek`);
    if (!it.passage || it.passage.length < 30) problems.push(`${it.id}: passage pendek`);
    // reading_mid wajib pakai notasi furigana pada kanji
    if (type === 'reading_mid') {
      const hasKanji = /[\u4e00-\u9fff]/.test(it.passage);
      const hasFurigana = /[\u4e00-\u9fff]+\[[ぁ-ん]+\]/.test(it.passage);
      if (hasKanji && !hasFurigana) problems.push(`${it.id}: kanji tanpa notasi furigana`);
      // jawaban juga harus ikut notasi kalau mengandung kanji
      if (/[\u4e00-\u9fff]/.test(it.answer) && !/[\u4e00-\u9fff]+\[[ぁ-ん]+\]/.test(it.answer)) {
        problems.push(`${it.id}: jawaban berkanji tanpa furigana`);
      }
    }
    // reading_short / info_retrieval: JANGAN pakai notasi furigana (gaya lama pakai kana)
    if (type !== 'reading_mid' && /\[[ぁ-ん]+\]/.test(it.passage)) {
      problems.push(`${it.id}: notasi furigana tidak dipakai di tipe ini`);
    }
    // jawaban harus benar-benar didukung passage
    if (!String(it.passage).replace(/\s+/g, '').length) problems.push(`${it.id}: passage kosong`);
  }
}

const merged = { ...existing };
for (const [type, items] of Object.entries(add)) merged[type] = [...(existing[type] || []), ...items];

for (const t of ['reading_short', 'reading_mid', 'info_retrieval']) {
  console.log(`${t.padEnd(16)}: ${(existing[t] || []).length} → ${merged[t].length}`);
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
