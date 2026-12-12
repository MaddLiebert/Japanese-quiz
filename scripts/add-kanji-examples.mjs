// Tambah contoh kata ke kanjiNotes.json — Poin 4B.
//
// Aturan:
// 1. Setiap entri WAJIB ada di JMdict (bentuk kanji + bacaan cocok). Script ini
//    memverifikasi ulang semuanya dan GAGAL kalau ada satu saja yang tidak cocok.
// 2. Arti (`m`) bahasa Indonesia, ditulis manual — bukan terjemahan mesin.
// 3. Tidak menimpa contoh yang sudah ada; hanya push.
// 4. Struktur objek tidak berubah: { desc, ex: [{ w, k, m }] }.
import { readFileSync, writeFileSync } from 'node:fs';

const notesPath = 'src/data/kanjiNotes.json';
const notes = JSON.parse(readFileSync(notesPath, 'utf8'));
const jm = JSON.parse(readFileSync('.hermes/_jmdict.json', 'utf8'));

// index JMdict: form -> kana[]
const jmForm = new Map();
for (const w of jm.words) {
  if (!w.kanji?.length || !w.kana?.length) continue;
  for (const kn of w.kanji) {
    if (!/^[\u4e00-\u9fff]+$/.test(kn.text)) continue;
    if (!jmForm.has(kn.text)) jmForm.set(kn.text, w.kana.map((k) => k.text));
  }
}

// [id, bentuk, bacaan, arti Indonesia]
const ADD = [
  ['kj_hyaku', '数百', 'すうひゃく', 'ratusan'],
  ['kj_sen', '数千', 'すうせん', 'ribuan'],
  ['kj_man', '万年筆', 'まんねんひつ', 'pulpen'],
  ['kj_ka', '火山', 'かざん', 'gunung berapi'],
  ['kj_sui', '水道', 'すいどう', 'saluran air'],
  ['kj_moku', '並木', 'なみき', 'pohon di tepi jalan'],
  ['kj_moku', '植木', 'うえき', 'tanaman hias'],
  ['kj_kin', '金魚', 'きんぎょ', 'ikan mas koki'],
  ['kj_kin', '金色', 'きんいろ', 'warna emas'],
  ['kj_do', '土産', 'みやげ', 'oleh-oleh'],
  ['kj_do', '粘土', 'ねんど', 'tanah liat'],
  ['kj_han', '半年', 'はんとし', 'setengah tahun'],
  ['kj_yama', '山道', 'やまみち', 'jalan gunung'],
  ['kj_kawa', '川上', 'かわかみ', 'hulu sungai'],
  ['kj_kawa', '川下', 'かわしも', 'hilir sungai'],
  ['kj_ten', '天井', 'てんじょう', 'langit-langit'],
  ['kj_ten', '天才', 'てんさい', 'jenius'],
  ['kj_sora', '空気', 'くうき', 'udara'],
  ['kj_sora', '青空', 'あおぞら', 'langit biru'],
  ['kj_ame', '大雨', 'おおあめ', 'hujan deras'],
  ['kj_ame', '雨具', 'あまぐ', 'perlengkapan hujan'],
  ['kj_kita', '北口', 'きたぐち', 'pintu utara'],
  ['kj_kita', '南北', 'なんぼく', 'utara dan selatan'],
  ['kj_minami', '南米', 'なんべい', 'Amerika Selatan'],
  ['kj_minami', '南極', 'なんきょく', 'Kutub Selatan'],
  ['kj_higashi', '東口', 'ひがしぐち', 'pintu timur'],
  ['kj_higashi', '東西', 'とうざい', 'timur dan barat'],
  ['kj_nishi', '西口', 'にしぐち', 'pintu barat'],
  ['kj_migi', '右折', 'うせつ', 'belok kanan'],
  ['kj_migi', '右側', 'みぎがわ', 'sisi kanan'],
  ['kj_hidari', '左折', 'させつ', 'belok kiri'],
  ['kj_hidari', '左側', 'ひだりがわ', 'sisi kiri'],
  ['kj_ue', '屋上', 'おくじょう', 'atap gedung'],
  ['kj_naka', '中心', 'ちゅうしん', 'pusat'],
  ['kj_soto', '外側', 'そとがわ', 'sisi luar'],
  ['kj_otoko', '長男', 'ちょうなん', 'anak laki-laki tertua'],
  ['kj_otoko', '男前', 'おとこまえ', 'tampan'],
  ['kj_onna', '長女', 'ちょうじょ', 'anak perempuan tertua'],
  ['kj_onna', '女性', 'じょせい', 'perempuan'],
  ['kj_me', '目薬', 'めぐすり', 'tetes mata'],
  ['kj_me', '目次', 'もくじ', 'daftar isi'],
  ['kj_mimi', '中耳', 'ちゅうじ', 'telinga bagian tengah'],
  ['kj_mimi', '耳元', 'みみもと', 'dekat telinga'],
  ['kj_kuchi', '口紅', 'くちべに', 'lipstik'],
  ['kj_kuchi', '窓口', 'まどぐち', 'loket'],
  ['kj_ashi', '足首', 'あしくび', 'pergelangan kaki'],
  ['kj_ashi', '遠足', 'えんそく', 'karyawisata'],
  ['kj_chiisai', '小鳥', 'ことり', 'burung kecil'],
  ['kj_chiisai', '小説', 'しょうせつ', 'novel'],
  ['kj_takai', '最高', 'さいこう', 'terbaik / tertinggi'],
  ['kj_takai', '高級', 'こうきゅう', 'mewah'],
  ['kj_yasui', '安物', 'やすもの', 'barang murah'],
  ['kj_atarashii', '新年', 'しんねん', 'tahun baru'],
  ['kj_furui', '古本', 'ふるほん', 'buku bekas'],
  ['kj_furui', '古典', 'こてん', 'karya klasik'],
  ['kj_nagai', '長所', 'ちょうしょ', 'kelebihan'],
  ['kj_nagai', '長年', 'ながねん', 'bertahun-tahun'],
  ['kj_ooi', '多数', 'たすう', 'banyak'],
  ['kj_ooi', '多様', 'たよう', 'beragam'],
  ['kj_sukunai', '少数', 'しょうすう', 'sedikit'],
  ['kj_sukunai', '少年', 'しょうねん', 'anak laki-laki'],
  ['kj_shiro', '白黒', 'しろくろ', 'hitam putih'],
  ['kj_miru', '見方', 'みかた', 'cara pandang'],
  ['kj_miru', '意見', 'いけん', 'pendapat'],
  ['kj_taberu', '定食', 'ていしょく', 'set makanan'],
  ['kj_taberu', '食器', 'しょっき', 'peralatan makan'],
  ['kj_nomu', '飲料', 'いんりょう', 'minuman'],
  ['kj_nomu', '飲食', 'いんしょく', 'makan minum'],
  ['kj_yasumu', '休日', 'きゅうじつ', 'hari libur'],
  ['kj_yasumu', '休憩', 'きゅうけい', 'istirahat'],
  ['kj_kau', '売買', 'ばいばい', 'jual beli'],
  ['kj_kau', '購買', 'こうばい', 'pembelian'],
  ['kj_iu', '一言', 'ひとこと', 'sepatah kata'],
  ['kj_iu', '方言', 'ほうげん', 'dialek'],
  ['kj_hanasu', '会話', 'かいわ', 'percakapan'],
  ['kj_yomu', '読者', 'どくしゃ', 'pembaca'],
  ['kj_yomu', '朗読', 'ろうどく', 'membaca nyaring'],
  ['kj_kou', '校長', 'こうちょう', 'kepala sekolah'],
  ['kj_go_word', '主語', 'しゅご', 'subjek'],
  ['kj_go_word', '敬語', 'けいご', 'bahasa hormat'],
  ['kj_kuni', '国王', 'こくおう', 'raja'],
  ['kj_sha', '社長', 'しゃちょう', 'presiden direktur'],
  ['kj_mise', '店長', 'てんちょう', 'manajer toko'],
  ['kj_mise', '書店', 'しょてん', 'toko buku'],
  ['kj_eki', '駅員', 'えきいん', 'petugas stasiun'],
  ['kj_eki', '駅弁', 'えきべん', 'bento stasiun'],
  ['kj_en', '円高', 'えんだか', 'yen menguat'],
  ['kj_en', '円安', 'えんやす', 'yen melemah'],
  ['kj_deru', '出発', 'しゅっぱつ', 'keberangkatan'],
  ['kj_deru', '出張', 'しゅっちょう', 'perjalanan dinas'],
  ['kj_mae', '前回', 'ぜんかい', 'waktu sebelumnya'],
  ['kj_aida', '年間', 'ねんかん', 'per tahun'],
  ['kj_aida', '人間', 'にんげん', 'manusia'],
  ['kj_hairu', '入学', 'にゅうがく', 'masuk sekolah'],
  ['kj_hairu', '入口', 'いりぐち', 'pintu masuk'],
  ['kj_tatsu', '夕立', 'ゆうだち', 'hujan sore hari'],
  ['kj_tatsu', '国立', 'こくりつ', 'negeri (milik negara)'],
  ['kj_go', '午前中', 'ごぜんちゅう', 'sepanjang pagi'],
  ['kj_go', '正午', 'しょうご', 'tengah hari'],
  ['kj_na', '名刺', 'めいし', 'kartu nama'],
  ['kj_na', '名人', 'めいじん', 'ahli'],
  ['kj_michi', '書道', 'しょどう', 'kaligrafi'],
  ['kj_kiku', '新聞社', 'しんぶんしゃ', 'perusahaan koran'],
  ['kj_kiku', '新聞紙', 'しんぶんし', 'kertas koran'],
  ['kj_tomo', '親友', 'しんゆう', 'sahabat'],
  ['kj_tomo', '友好', 'ゆうこう', 'persahabatan'],
  ['kj_sakana', '魚市場', 'うおいちば', 'pasar ikan'],
  ['kj_sakana', '魚類', 'ぎょるい', 'jenis ikan'],
];

// ---- verifikasi ketat sebelum menulis apa pun ----
const errors = [];
const dupCheck = new Map();

for (const [id, w, k, m] of ADD) {
  const node = notes[id];
  if (!node) {
    errors.push(`id tidak ada di kanjiNotes: ${id}`);
    continue;
  }
  const kana = jmForm.get(w);
  if (!kana) {
    errors.push(`${w}: bentuk tidak ada di JMdict`);
    continue;
  }
  if (!kana.includes(k)) {
    errors.push(`${w}: bacaan "${k}" tidak cocok, JMdict punya [${kana.join(', ')}]`);
  }
  if (!m || !m.trim()) errors.push(`${w}: arti Indonesia kosong`);
  if (node.ex.some((e) => e.w === w)) errors.push(`${id}: "${w}" sudah ada (duplikat)`);
  const key = `${id}|${w}`;
  if (dupCheck.has(key)) errors.push(`duplikat di daftar: ${w}`);
  dupCheck.set(key, true);
}

if (errors.length) {
  console.error('GAGAL — tidak ada yang ditulis:');
  errors.forEach((e) => console.error('  ✗ ' + e));
  process.exit(1);
}

// ---- tulis ----
let added = 0;
for (const [id, w, k, m] of ADD) {
  notes[id].ex.push({ w, k, m });
  added++;
}
writeFileSync(notesPath, JSON.stringify(notes, null, 2) + '\n');

// ---- laporan ----
const dist = {};
let totalEx = 0;
for (const [id, v] of Object.entries(notes)) {
  if (id === '_readme') continue;
  const c = (v.ex || []).length;
  dist[c] = (dist[c] || 0) + 1;
  totalEx += c;
}
console.log('contoh ditambahkan:', added);
console.log('total contoh sekarang:', totalEx);
console.log('distribusi contoh/kanji:', JSON.stringify(dist));
const under = Object.entries(notes).filter(([id, v]) => id !== '_readme' && (v.ex || []).length < 4);
console.log('kanji dengan <4 contoh:', under.length, under.map(([id]) => id).join(' '));
