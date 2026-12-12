// Tambah katakana lanjutan ke src/data/katakana.json (v3.0, poin 2).
//
// Kondisi awal: katakana.json hanya 46 item, SEMUA type "seion". Akibatnya tab
// Dakuon/Handakuon/Yoon di Practice & Learn menampilkan halaman KOSONG.
//
// Skrip ini MENAMBAH (tidak menyentuh 46 seion yang sudah ada):
//   dakuon      20  (ガ ギ グ … ボ)
//   handakuon    5  (パ ピ プ ペ ポ)
//   yoon        33  (キャ キュ キョ … ピョ) — cermin hiragana yoon
//   modern      26  (ファ ウィ ヴ ティ シェ …) — bunyi serapan
// Total menjadi 130 item.
//
// ッ (sokuon) dan ー (choon) SENGAJA TIDAK dimasukkan ke file ini: keduanya
// bukan suku kata, tidak punya romaji, dan kalau masuk ke sini akan otomatis
// ikut ke pool kuis di 8 konsumen (quiz, deathquiz, n5exam, multiplayer,
// profile, …) sehingga pemain dapat soal "ッ = ?" tanpa jawaban. Keduanya
// ditangani terpisah di src/data/katakanaSpecial.json (halaman Belajar saja).
//
// Jalankan: node scripts/add-katakana-advanced.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PATH = join(ROOT, 'src', 'data', 'katakana.json');
const CHECK = process.argv.includes('--check');

const current = JSON.parse(readFileSync(PATH, 'utf8'));
const seion = current.filter((x) => x.type === 'seion');

// ── 1. Dakuon (20) — cermin hiragana dakuon, termasuk ヂ/ヅ ──────────────────
// ヂ & ヅ tetap dimasukkan walau jarang dipakai, supaya paralel dengan ぢ/づ
// di hiragana. Romaji-nya juga dicerminkan (di, du) — bukan ji/zu — agar
// perilakunya identik dengan hiragana yang sudah ada.
const DAKUON = [
  ['ga', 'ガ', 'ga', 'ga'], ['gi', 'ギ', 'gi', 'ga'], ['gu', 'グ', 'gu', 'ga'],
  ['ge', 'ゲ', 'ge', 'ga'], ['go', 'ゴ', 'go', 'ga'],
  ['za', 'ザ', 'za', 'za'], ['ji', 'ジ', 'ji', 'za'], ['zu', 'ズ', 'zu', 'za'],
  ['ze', 'ゼ', 'ze', 'za'], ['zo', 'ゾ', 'zo', 'za'],
  ['da', 'ダ', 'da', 'da'], ['di', 'ヂ', 'di', 'da'], ['du', 'ヅ', 'du', 'da'],
  ['de', 'デ', 'de', 'da'], ['do', 'ド', 'do', 'da'],
  ['ba', 'バ', 'ba', 'ba'], ['bi', 'ビ', 'bi', 'ba'], ['bu', 'ブ', 'bu', 'ba'],
  ['be', 'ベ', 'be', 'ba'], ['bo', 'ボ', 'bo', 'ba'],
];

// ── 2. Handakuon (5) ────────────────────────────────────────────────────────
const HANDAKUON = [
  ['pa', 'パ', 'pa', 'pa'], ['pi', 'ピ', 'pi', 'pa'], ['pu', 'プ', 'pu', 'pa'],
  ['pe', 'ペ', 'pe', 'pa'], ['po', 'ポ', 'po', 'pa'],
];

// ── 3. Yoon (33) — urutan & romaji PERSIS cermin hiragana yoon ──────────────
const YOON = [
  ['kya', 'キャ', 'kya'], ['kyu', 'キュ', 'kyu'], ['kyo', 'キョ', 'kyo'],
  ['sha', 'シャ', 'sha'], ['shu', 'シュ', 'shu'], ['sho', 'ショ', 'sho'],
  ['cha', 'チャ', 'cha'], ['chu', 'チュ', 'chu'], ['cho', 'チョ', 'cho'],
  ['nya', 'ニャ', 'nya'], ['nyu', 'ニュ', 'nyu'], ['nyo', 'ニョ', 'nyo'],
  ['hya', 'ヒャ', 'hya'], ['hyu', 'ヒュ', 'hyu'], ['hyo', 'ヒョ', 'hyo'],
  ['mya', 'ミャ', 'mya'], ['myu', 'ミュ', 'myu'], ['myo', 'ミョ', 'myo'],
  ['rya', 'リャ', 'rya'], ['ryu', 'リュ', 'ryu'], ['ryo', 'リョ', 'ryo'],
  ['gya', 'ギャ', 'gya'], ['gyu', 'ギュ', 'gyu'], ['gyo', 'ギョ', 'gyo'],
  ['ja', 'ジャ', 'ja'], ['ju', 'ジュ', 'ju'], ['jo', 'ジョ', 'jo'],
  ['bya', 'ビャ', 'bya'], ['byu', 'ビュ', 'byu'], ['byo', 'ビョ', 'byo'],
  ['pya', 'ピャ', 'pya'], ['pyu', 'ピュ', 'pyu'], ['pyo', 'ピョ', 'pyo'],
];

// ── 4. Modern (26) — bunyi serapan; tidak ada padanannya di hiragana ────────
// row dipakai untuk mengelompokkan di halaman Belajar.
const MODERN = [
  ['fa', 'ファ', 'fa', 'fa'], ['fi', 'フィ', 'fi', 'fa'],
  ['fe', 'フェ', 'fe', 'fa'], ['fo', 'フォ', 'fo', 'fa'],
  ['wi', 'ウィ', 'wi', 'wi'], ['we', 'ウェ', 'we', 'wi'], ['wo_modern', 'ウォ', 'wo', 'wi'],
  // ヴ TIDAK punya data goresan di kanji-writer-data-jp (satu-satunya dari 84).
  // Ditandai noStroke supaya isWritable() menolaknya → tidak ada kanvas kosong
  // atau request 404 di fitur Menulis. Tetap ikut kuis & halaman Belajar.
  ['vu', 'ヴ', 'vu', 'vu', true],
  ['ti', 'ティ', 'ti', 'ti'], ['dhi', 'ディ', 'di', 'di'],
  ['tu', 'トゥ', 'tu', 'tu'], ['dhu', 'ドゥ', 'du', 'du'],
  ['tsa', 'ツァ', 'tsa', 'tsa'], ['tsi', 'ツィ', 'tsi', 'tsa'],
  ['tse', 'ツェ', 'tse', 'tsa'], ['tso', 'ツォ', 'tso', 'tsa'],
  ['she', 'シェ', 'she', 'she'], ['je', 'ジェ', 'je', 'je'], ['che', 'チェ', 'che', 'che'],
  ['si', 'スィ', 'si', 'si'], ['zi', 'ズィ', 'zi', 'zi'],
  ['kwa', 'クァ', 'kwa', 'kwa'], ['gwa', 'グァ', 'gwa', 'gwa'],
  ['ye', 'イェ', 'ye', 'ye'], ['fyu', 'フュ', 'fyu', 'fyu'], ['dyu', 'デュ', 'dyu', 'dyu'],
];

const build = (type, rows) =>
  rows.map(([key, char, romaji, row, noStroke]) => ({
    id: `kata_${key}`,
    char,
    romaji,
    script: 'katakana',
    type,
    row: row ?? key,
    // Hanya ada kalau true — menjaga 46 seion & mayoritas item tetap persis
    // seperti bentuk aslinya (tidak menambah field yang tidak perlu).
    ...(noStroke ? { noStroke: true } : {}),
  }));

const added = [
  ...build('dakuon', DAKUON),
  ...build('handakuon', HANDAKUON),
  ...build('yoon', YOON),
  ...build('modern', MODERN),
];

// ── Validasi sebelum menulis ────────────────────────────────────────────────
const problems = [];
const all = [...seion, ...added];

const ids = all.map((x) => x.id);
const chars = all.map((x) => x.char);
if (new Set(ids).size !== ids.length) problems.push('ada id duplikat');
if (new Set(chars).size !== chars.length) problems.push('ada char duplikat');

const expect = { seion: 46, dakuon: 20, handakuon: 5, yoon: 33, modern: 26 };
const counts = {};
for (const x of all) counts[x.type] = (counts[x.type] || 0) + 1;
for (const [t, n] of Object.entries(expect)) {
  if (counts[t] !== n) problems.push(`type ${t}: ${counts[t] ?? 0}, harusnya ${n}`);
}
for (const x of all) {
  if (!x.id || !x.char || !x.romaji || !x.script || !x.type || !x.row) {
    problems.push(`item tidak lengkap: ${JSON.stringify(x)}`);
    break;
  }
  if (x.script !== 'katakana') problems.push(`script salah: ${x.id}`);
}

// Romaji kembar DIIZINKAN (hiragana pun begitu: じ/ぢ = ji, ず/づ = zu).
// Kuis tetap aman karena questionBuilder.getDisplaySignatures menolak dua opsi
// dengan romaji sama muncul bersamaan. Di sini hanya dilaporkan sebagai info.
const romajiDup = {};
for (const x of all) (romajiDup[x.romaji] ||= []).push(x.char);

console.log('── Ringkasan ──');
console.log(`sebelum : ${current.length} item`);
console.log(`sesudah : ${all.length} item`);
console.log(`ditambah: ${added.length}`);
console.log('per type:', JSON.stringify(counts));
const dupInfo = Object.entries(romajiDup).filter(([, v]) => v.length > 1);
console.log(`romaji kembar (diizinkan, sama seperti hiragana): ${dupInfo.length}`);
for (const [r, v] of dupInfo) console.log(`  ${r}: ${v.join(', ')}`);

if (problems.length) {
  console.error('\nDIBATALKAN — file tidak ditulis:');
  for (const p of problems) console.error(`  ✖ ${p}`);
  process.exit(1);
}

if (CHECK) {
  console.log('\n--check: file tidak ditulis.');
  process.exit(0);
}

writeFileSync(PATH, `${JSON.stringify(all, null, 2)}\n`, 'utf8');
console.log(`\n✔ Ditulis: ${all.length} item ke src/data/katakana.json`);
