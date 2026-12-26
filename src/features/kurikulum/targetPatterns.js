// Pola target (partikel / bentuk) yang dipelajari di satu 文型 — dipakai untuk
// memberi garis bawah di halaman baca.
//
// ⚠️ Modul ini TIDAK meng-import JSON. Alasannya: test Node murni tidak bisa
// membaca JSON tanpa import attribute, dan aturan repo melarang modul murni
// meng-import JSON. Data diberikan lewat parameter dari pemanggil & dari test.
//
// Tiga bug nyata yang ditemukan saat uji dan cara mencegahnya:
//
//  1. `お【は】よう ございます` — は digarisbawahi di TENGAH kata.
//     → partikel tunggal hanya ditandai kalau bukan bagian kata lain
//       (isInsideWord).
//
//  2. `こ【の】 本` — の di この bukan partikel.
//     → この/その/あの/どの masuk daftar kata pengecualian.
//
//  3. `待って ください` tidak ditandai padahal itu pola bab 14.
//     → pola dicocokkan dengan spasi opsional (て\s*ください).

// pola cadangan untuk penjelasan yang tidak ada di grammar.json
export const EXTRA_CHAR = {
  g_koko_soko_asoko: ['ここ', 'そこ', 'あそこ', 'どこ', 'こちら', 'そちら', 'あちら', 'どちら'],
  g_futsuu_kei: [],
  g_meishi_shuushoku: [],
  g_tara: ['たら'],
  g_temo: ['ても'],
  // bentuk negatif & pola bab 21/23 (penjelasan di bunpouExtra.json)
  g_to_omoimasu: ['と 思います', 'と思います'],
  g_to_omoimasu_neg: ['と 思います', 'と思います'],
  g_to_iimashita: ['と 言いました', 'と言いました'],
  g_deshou: ['でしょう'],
  g_toki_neg: ['とき'],
  g_ja_arimasen: ['じゃ ありません', 'じゃありません', 'では ありません'],
  g_adj_neg: ['くない'],
  g_arimasen: ['ありません', 'いません'],
  g_takunai: ['たくない'],
  g_dekimasen: ['できません'],
  g_takotogaarimasen: ['ことが ありません', 'ことがありません'],
  g_futsuu_neg: [],
};

// Partikel tunggal: hanya dianggap pola kalau berdiri sendiri sebagai kata.
export const SINGLE_PARTICLES = new Set([
  'は', 'が', 'を', 'に', 'で', 'と', 'も', 'の', 'や', 'へ', 'か', 'ね', 'よ',
]);

// Batas "kata" untuk partikel.
//
// Teks buku menulis `わたしは` tanpa spasi sebelum partikel, jadi batas kiri
// harus mengizinkan kana juga. Tapi kalau dibiarkan bebas, `おはよう` akan
// salah ditandai (は di tengah kata).
//
// Solusinya: daftar kata yang MENGANDUNG partikel tapi bukan partikel. Ini
// bukan daftar lengkap — hanya yang benar-benar muncul di buku MNN bab 1–25.
// Kalau nanti ada kata baru yang salah tandai, tambahkan ke sini.
const NOT_PARTICLE_WORDS = [
  'おはよう', 'こんばんは', 'こんにちは', 'おやすみなさい', 'さようなら',
  'はじめまして', 'はやく', 'はなし', 'はし', 'はい', 'はる', 'はるか',
  'ばん', 'ばんごう', 'ばんごはん', 'ばんそうこう',
  'かばん', 'かばん', 'しんぶん', 'たいへん', 'へん', 'じかん',
  'ともだち', 'あなた', 'あなた', 'みなさん', 'せんせい', 'がくせい',
  'でんわ', 'でんしゃ', 'でぐち', 'でます', 'でした', 'ではない', 'では',
  'とても', 'ところ', 'どころ', 'こと', 'ごと',
  'かお', 'かおく', 'なおします', 'おなか', 'なか', 'なのか',
  'わたし', 'あなた', 'どなた', 'かた',
  'この', 'その', 'あの', 'どの', 'こんな', 'そんな', 'あんな', 'どんな',
  'もの', 'のも', 'ので', 'のに', 'のは',
];

// Batas untuk partikel tunggal.
// Kiri: awal string, spasi, tanda baca, ATAU kana/kanji (わたし|は).
// Kanan: akhir string, spasi, atau tanda baca.
// Penyaring kata (おはよう dsb.) dilakukan di isInsideWord(), bukan di regex —
// karena regex lookbehind tidak bisa memeriksa daftar kata.
const LEFT_BOUND = '(?<=^|[\\s　、。「」（）\\]\\[]|[\\u3040-\\u30ff\\u4e00-\\u9faf々])';
const RIGHT_BOUND = '(?=$|[\\s　、。「」（）\\]\\[。、！？])';

/**
 * Daftar pola yang harus digarisbawahi untuk satu 文型.
 * @param {string} note  kunci "g:xxx" atau "x:xxx"
 * @param {object} opts
 * @param {Map<string,{char?:string}>} opts.grammarById  grammar.json sebagai map
 * @returns {string[]}
 */
export function targetPatterns(note, { grammarById } = {}) {
  if (!note) return [];
  const [kind, id] = note.split(':');
  if (!id) return [];

  if (kind === 'x') return EXTRA_CHAR[id] || [];

  const g = grammarById?.get(id);
  if (g?.char) {
    return String(g.char)
      .split(/[、,／/]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * Pola gabungan satu bab — dipakai untuk 例文 & 会話, di mana satu kalimat
 * bisa memuat beberapa pola bab sekaligus.
 * @param {object} chapter
 * @param {object} opts  diteruskan ke targetPatterns
 * @returns {string[]}
 */
export function chapterPatterns(chapter, opts) {
  const all = new Set();
  for (const b of chapter.bunpou || []) {
    for (const p of targetPatterns(b.note, opts)) all.add(p);
  }
  return [...all].filter(Boolean).sort((a, b) => b.length - a.length);
}

/**
 * Cek apakah partikel di posisi tertentu sebenarnya bagian dari kata lain.
 * Contoh: `おはよう` → は di index 1 adalah bagian kata, bukan partikel.
 *
 * Cara: cari kata pengecualian yang MEMUAT partikel pada posisi yang cocok.
 * Bukan hanya yang berakhiran partikel — `おはよう` berakhir う, tapi は di
 * dalamnya tetap bukan partikel.
 */
export function isInsideWord(text, index, particle) {
  const start = Math.max(0, index - 6);
  const end = Math.min(text.length, index + particle.length + 6);
  const window = text.slice(start, end);
  const rel = index - start;

  for (const w of NOT_PARTICLE_WORDS) {
    let from = 0;
    for (;;) {
      const pos = w.indexOf(particle, from);
      if (pos < 0) break;
      // posisi partikel di dalam kata harus sama dengan posisi relatif di window
      const wStart = rel - pos;
      if (wStart >= 0 && window.startsWith(w, wStart)) return true;
      from = pos + 1;
    }
  }
  return false;
}

export { NOT_PARTICLE_WORDS };

/**
 * Bangun regex untuk mencari pola dalam kalimat.
 * - partikel tunggal → butuh batas kata (spasi / tanda baca / awal-akhir)
 * - pola lain       → spasi dianggap opsional (てください cocok dengan て ください)
 */
export function buildPatternRegex(patterns) {
  const parts = [];
  for (const p of patterns) {
    const esc = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (SINGLE_PARTICLES.has(p)) {
      parts.push(`${LEFT_BOUND}${esc}${RIGHT_BOUND}`);
    } else {
      // spasi opsional di antara karakter pola
      parts.push(esc.split('').join('\\s*'));
    }
  }
  if (!parts.length) return null;
  // yang lebih panjang didahulukan supaya てください menang atas て
  return new RegExp(`(${parts.join('|')})`, 'g');
}
