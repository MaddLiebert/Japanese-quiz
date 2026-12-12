// Tambah soal JLPT v3.0 poin 3 (variasi soal) ke src/data/n5-exam.json.
//
// PRIORITAS diambil dari pengukuran, bukan tebakan. Kontribusi overlap:
//   orthography   61% overlap → 25,3% kontribusi  ← terbesar
//   context_vocab 61% overlap → 20,5% kontribusi  ← kedua
//   paraphrase    67% overlap → 12,1%
//   sentence_comp 62% overlap →  7,2%
//   text_grammar  65% overlap →  6,8%
//
// Target sesuai scope (tanpa menyentuh listening):
//   orthography          8 → 16   (+8)
//   context_vocab       10 → 18   (+8)
//   paraphrase           6 → 14   (+8)
//   sentence_composition 8 → 18   (+10)
//   text_grammar         8 → 20   (+12)
//
// ATURAN WAJIB (dijaga orthographyGuard.test.js):
//   a. Tiap soal 4 opsi unik, correctIndex valid, answer == options[correctIndex]
//   b. TIDAK BOLEH ada katakana di opsi soal kanji (ベ vs べ tak terbedakan)
//   c. TIDAK BOLEH ada opsi yang BACAANNYA sama dengan jawaban (dua jawaban benar)
//
// Untuk (c) script ini memeriksa setiap kandidat opsi ke JMdict. Kandidat yang
// bacaannya bentrok otomatis DITOLAK — bukan dipercaya begitu saja.
//
// Jalankan: node scripts/add-jlpt-variety.mjs [--check]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(ROOT, 'src/data/n5-exam.json');
const JMDICT = join(ROOT, '.hermes', '_jmdict.json');

const toHiragana = (s) =>
  [...String(s)]
    .map((c) => {
      const n = c.codePointAt(0);
      return n >= 0x30a1 && n <= 0x30f6 ? String.fromCodePoint(n - 0x60) : c;
    })
    .join('');

// Peta kanji → set bacaan (hiragana), dari JMdict.
const buildReadingMap = () => {
  if (!existsSync(JMDICT)) return null;
  const jm = JSON.parse(readFileSync(JMDICT, 'utf8'));
  const map = new Map();
  for (const w of jm.words || []) {
    const readings = (w.kana || []).map((k) => toHiragana(k.text));
    for (const k of w.kanji || []) {
      if (!map.has(k.text)) map.set(k.text, new Set());
      for (const r of readings) map.get(k.text).add(r);
    }
  }
  return map;
};
const READINGS = buildReadingMap();

const KATAKANA = /[\u30a1-\u30f6]/;

const ORTHO_PROMPT = 'つぎの ことばを かんじで かきます。いちばん いい ものを えらんで ください。\n';

// ── orthography: [id, kana, benar, d1, d2, d3, penjelasan]
const ORTHOGRAPHY = [
  ['n5ort_009', 'えき', '駅', '馬', '駐', '駒', '「えき」= 駅 (stasiun). 馬=うま, 駒=こま, 駐=ちゅう — beda bacaan & arti.'],
  ['n5ort_010', 'くすり', '薬', '楽', '菜', '草', '「くすり」= 薬 (obat). 楽=らく, 菜=な, 草=くさ — 薬 memakai 楽 sebagai komponen bunyi.'],
  ['n5ort_011', 'じしょ', '辞書', '辞所', '寺書', '詞書', '「じしょ」= 辞書 (kamus). 辞 = kata, 書 = tulisan.'],
  ['n5ort_012', 'でんわ', '電話', '田話', '電詰', '伝話', '「でんわ」= 電話 (telepon). 電 = listrik, 話 = bicara.'],
  ['n5ort_013', 'せんたく', '洗濯', '洗宅', '洗託', '洗択', '「せんたく」= 洗濯 (mencuci). 洗 = cuci, 濯 = bilas.'],
  ['n5ort_014', 'りょうり', '料理', '料里', '量理', '科理', '「りょうり」= 料理 (masakan). 料 = bahan, 理 = atur.'],
  ['n5ort_015', 'べんきょう', '勉強', '勉供', '免強', '勉張', '「べんきょう」= 勉強 (belajar). 勉 = usaha, 強 = kuat.'],
  ['n5ort_016', 'しごと', '仕事', '土事', '仕多', '住事', '「しごと」= 仕事 (pekerjaan). 仕 = mengerjakan, 事 = hal.'],
];

// ── context_vocab: [id, prompt, benar, d1, d2, d3, penjelasan]
const CONTEXT_VOCAB = [
  ['n5ctx_011', 'あしたは （　　）が やすみです。', 'がっこう', 'ほん', 'くつ', 'かさ', 'Besok sekolah libur = がっこうが やすみ. Opsi lain benda, bukan tempat.'],
  ['n5ctx_012', 'でんしゃの なかで （　　）を よみます。', 'ほん', 'くつ', 'みず', 'でんわ', 'Membaca buku di kereta = ほんを よむ. よむ hanya cocok untuk ほん.'],
  ['n5ctx_013', 'さむいですから、（　　）を きます。', 'コート', 'ぼうし', 'くつした', 'めがね', 'Pakai mantel saat dingin. きます (memakai badan) cocok untuk コート.'],
  ['n5ctx_014', 'のどが かわきました。（　　）を のみます。', 'みず', 'ごはん', 'パン', 'くだもの', 'Haus → minum air. のみます hanya untuk cairan.'],
  ['n5ctx_015', 'へやが （　　）ですから、まどを しめます。', 'さむい', 'あつい', 'ひろい', 'あかるい', 'Menutup jendela karena dingin. あつい akan membuat orang membuka jendela.'],
  ['n5ctx_016', 'この みせの ケーキは とても （　　）です。', 'おいしい', 'たかい', 'ながい', 'はやい', 'Kue dinilai dari rasa = おいしい. Opsi lain mengukur harga/panjang/kecepatan.'],
  ['n5ctx_017', 'まいばん １１じに （　　）。', 'ねます', 'おきます', 'たべます', 'よみます', 'Jam 11 malam kegiatan wajar = ねます (tidur).'],
  ['n5ctx_018', 'ともだちと えきで （　　）。', 'あいました', 'たべました', 'のみました', 'かきました', 'Bertemu di stasiun = あいました. Opsi lain tidak cocok dengan で あう.'],
];

const wrap = (arr) => arr.map(([id, prompt, answer, ...rest]) => {
  const explanation = rest.pop();
  return { id, prompt, options: [answer, ...rest], correctIndex: 0, answer, explanation };
});

// orthography punya bentuk prompt berbeda: kalimat instruksi + 「kana」 di baris baru.
const wrapOrtho = (arr) => arr.map(([id, kana, answer, ...rest]) => {
  const explanation = rest.pop();
  return {
    id,
    prompt: `${ORTHO_PROMPT}「${kana}」`,
    options: [answer, ...rest],
    correctIndex: 0,
    answer,
    explanation,
  };
});

// ── Validasi ketat sebelum menulis ──────────────────────────────────────────
const existing = JSON.parse(readFileSync(FILE, 'utf8'));
const problems = [];

const checkItem = (item, type) => {
  const opts = item.options || [];
  if (opts.length !== 4) problems.push(`${item.id}: opsi ${opts.length}, harus 4`);
  if (new Set(opts).size !== 4) problems.push(`${item.id}: opsi kembar ${JSON.stringify(opts)}`);
  if (opts[item.correctIndex] !== item.answer) problems.push(`${item.id}: answer ≠ options[correctIndex]`);
  if (!item.explanation || item.explanation.length < 20) problems.push(`${item.id}: penjelasan terlalu pendek`);

  if (type === 'orthography') {
    const target = toHiragana((String(item.prompt).match(/「(.+?)」\s*$/) || [])[1] || '');
    if (!target) problems.push(`${item.id}: prompt tidak punya 「kana」 di akhir`);
    for (const [i, opt] of opts.entries()) {
      if (i === item.correctIndex) continue;
      // (b) tidak boleh ada katakana di opsi kanji
      if (KATAKANA.test(opt)) problems.push(`${item.id}: opsi "${opt}" ber-katakana`);
      // (c) bacaan tidak boleh sama dengan jawaban
      const found = READINGS?.get(opt);
      if (found && found.has(target)) problems.push(`${item.id}: opsi "${opt}" bacaannya juga ${target} → DUA JAWABAN BENAR`);
    }
    // jawaban sendiri harus benar-benar dibaca sesuai target
    const own = READINGS?.get(item.answer);
    if (READINGS && (!own || !own.has(target))) problems.push(`${item.id}: "${item.answer}" tidak terbaca ${target} menurut JMdict`);
  }
};

const newOrtho = wrapOrtho(ORTHOGRAPHY);
const newCtx = wrap(CONTEXT_VOCAB);

// id tidak boleh bentrok dengan yang lama maupun sesama batch
for (const [type, items] of [['orthography', newOrtho], ['context_vocab', newCtx]]) {
  const oldIds = new Set((existing[type] || []).map((x) => x.id));
  const seen = new Set();
  for (const it of items) {
    if (oldIds.has(it.id)) problems.push(`${it.id}: id sudah ada`);
    if (seen.has(it.id)) problems.push(`${it.id}: id kembar di batch`);
    seen.add(it.id);
    checkItem(it, type);
  }
}

const merged = {
  ...existing,
  orthography: [...existing.orthography, ...newOrtho],
  context_vocab: [...existing.context_vocab, ...newCtx],
};

console.log('orthography   :', existing.orthography.length, '→', merged.orthography.length, '(target 16)');
console.log('context_vocab :', existing.context_vocab.length, '→', merged.context_vocab.length, '(target 18)');
console.log('JMdict tersedia:', READINGS ? 'ya' : 'TIDAK (cek bacaan dilewati)');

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
