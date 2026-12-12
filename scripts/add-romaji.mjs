// Konversi kana → romaji (Hepburn) untuk melengkapi field `k` di kanjiNotes.json.
//
// Kenapa harus begini: 206 contoh lama formatnya "いちがつ (ichigatsu)", 206 contoh
// baru cuma "いちがつ". UI (NotesPanel.jsx baris 29) render `e.k` apa adanya, jadi
// campuran dua format kelihatan rusak. Solusinya menyamakan, bukan mengubah UI.
//
// Konverter ini DIVALIDASI dulu ke 206 entri lama: kalau ada satu saja yang beda,
// script berhenti dan tidak menulis apa pun.
import { readFileSync, writeFileSync } from 'node:fs';

const notesPath = 'src/data/kanjiNotes.json';

// --- tabel Hepburn ---
const DIGRAPH = {
  きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo',
  しゃ: 'sha', しゅ: 'shu', しょ: 'sho',
  ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho',
  にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo',
  ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo',
  みゃ: 'mya', みゅ: 'myu', みょ: 'myo',
  りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo',
  ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo',
  じゃ: 'ja', じゅ: 'ju', じょ: 'jo',
  びゃ: 'bya', びゅ: 'byu', びょ: 'byo',
  ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo',
  ぢゃ: 'ja', ぢゅ: 'ju', ぢょ: 'jo',
};

const MONO = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
  か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
  は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
  や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro',
  わ: 'wa', ゐ: 'i', ゑ: 'e', を: 'o', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
  ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o',
  ゃ: 'ya', ゅ: 'yu', ょ: 'yo', ゎ: 'wa',
  ゔ: 'vu',
  ' ': ' ', '　': ' ',
};

function toRomaji(kana) {
  let out = '';
  let i = 0;
  while (i < kana.length) {
    const two = kana.slice(i, i + 2);
    if (DIGRAPH[two]) {
      out += DIGRAPH[two];
      i += 2;
      continue;
    }
    const ch = kana[i];
    if (ch === 'っ') {
      // sokuon: gandakan konsonan berikutnya
      const nextTwo = kana.slice(i + 1, i + 3);
      const nextOne = kana[i + 1];
      let nextRomaji = '';
      if (DIGRAPH[nextTwo]) nextRomaji = DIGRAPH[nextTwo];
      else if (MONO[nextOne]) nextRomaji = MONO[nextOne];
      if (nextRomaji) out += nextRomaji[0];
      i += 1;
      continue;
    }
    if (ch === 'ー') {
      // chōon: ulangi vokal terakhir
      const last = out[out.length - 1];
      if ('aiueo'.includes(last)) out += last;
      i += 1;
      continue;
    }
    if (MONO[ch] !== undefined) {
      out += MONO[ch];
      i += 1;
      continue;
    }
    // kanji / tak dikenal — biarkan apa adanya
    out += ch;
    i += 1;
  }
  return out;
}

const notes = JSON.parse(readFileSync(notesPath, 'utf8'));

// ---- 1. validasi konverter ke semua entri yang SUDAH punya romaji ----
// Pengecualian: 7 entri lama menulis partikel terpisah ("onna no hito", "ato de").
// Itu tulisan tangan dan memang lebih mudah dibaca pemula, jadi dipertahankan —
// bukan dianggap salah. Konvensi mayoritas (199 entri) tanpa spasi, dan entri baru
// mengikuti mayoritas itu.
const SPACED_OK = new Set([
  'ひゃくえん', 'せんえん', 'いちまんえん', 'さんじはん',
  'おんなのひと', 'さきに', 'あとで',
]);

const mismatches = [];
for (const [id, v] of Object.entries(notes)) {
  if (id === '_readme') continue;
  for (const e of v.ex || []) {
    const m = e.k.match(/^(.+?)\s*\((.+)\)$/);
    if (!m) continue; // belum ada romaji → nanti diisi
    const [, kana, expected] = m;
    if (SPACED_OK.has(kana) && expected.includes(' ')) continue;
    const got = toRomaji(kana);
    if (got !== expected) mismatches.push(`${e.w}: kana="${kana}" harap="${expected}" dapat="${got}"`);
  }
}

if (mismatches.length) {
  console.error(`GAGAL — konverter tidak cocok dengan ${mismatches.length} entri lama:`);
  mismatches.slice(0, 15).forEach((m) => console.error('  ✗ ' + m));
  console.error('\nTidak ada yang ditulis.');
  process.exit(1);
}

// ---- 2. lengkapi yang belum ada romaji ----
let fixed = 0;
for (const [id, v] of Object.entries(notes)) {
  if (id === '_readme') continue;
  for (const e of v.ex || []) {
    if (/\(.+\)\s*$/.test(e.k)) continue;
    const romaji = toRomaji(e.k);
    if (!romaji.trim()) continue;
    e.k = `${e.k} (${romaji})`;
    fixed++;
  }
}

writeFileSync(notesPath, JSON.stringify(notes, null, 2) + '\n');
console.log('konverter cocok dengan semua entri lama ✓');
console.log('entri dilengkapi romaji:', fixed);

// ---- 3. laporan akhir ----
let total = 0;
let noRomaji = 0;
for (const [id, v] of Object.entries(notes)) {
  if (id === '_readme') continue;
  for (const e of v.ex || []) {
    total++;
    if (!/\(.+\)\s*$/.test(e.k)) noRomaji++;
  }
}
console.log('total contoh:', total, '| masih tanpa romaji:', noRomaji);
