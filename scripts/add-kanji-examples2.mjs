// Batch 2 — lengkapi kanji yang masih <4 contoh.
// Semua entri diverifikasi ulang ke JMdict (bentuk + bacaan), arti Indonesia manual.
import { readFileSync, writeFileSync } from 'node:fs';

const notesPath = 'src/data/kanjiNotes.json';
const notes = JSON.parse(readFileSync(notesPath, 'utf8'));
const jm = JSON.parse(readFileSync('.hermes/_jmdict.json', 'utf8'));

const jmForm = new Map();
for (const w of jm.words) {
  if (!w.kanji?.length || !w.kana?.length) continue;
  for (const kn of w.kanji) {
    if (!/^[\u4e00-\u9fff]+$/.test(kn.text)) continue;
    if (!jmForm.has(kn.text)) jmForm.set(kn.text, w.kana.map((k) => k.text));
  }
}

const ADD = [
  ['kj_ichi', '一', 'いち', 'satu'],
  ['kj_ichi', '一人', 'ひとり', 'satu orang'],
  ['kj_ni', '二', 'に', 'dua'],
  ['kj_ni', '二階', 'にかい', 'lantai dua'],
  ['kj_san', '三時', 'さんじ', 'jam tiga'],
  ['kj_san', '三人', 'さんにん', 'tiga orang'],
  ['kj_yon', '四時', 'よじ', 'jam empat'],
  ['kj_yon', '四国', 'しこく', 'Shikoku (pulau)'],
  ['kj_go_five', '五日', 'いつか', 'tanggal lima'],
  ['kj_go_five', '五輪', 'ごりん', 'Olimpiade'],
  ['kj_roku', '六月', 'ろくがつ', 'Juni'],
  ['kj_roku', '十六', 'じゅうろく', 'enam belas'],
  ['kj_nana', '七時', 'しちじ', 'jam tujuh'],
  ['kj_nana', '七夕', 'たなばた', 'festival Tanabata'],
  ['kj_hachi', '八月', 'はちがつ', 'Agustus'],
  ['kj_hachi', '十八', 'じゅうはち', 'delapan belas'],
  ['kj_kyuu', '九日', 'ここのか', 'tanggal sembilan'],
  ['kj_kyuu', '九州', 'きゅうしゅう', 'Kyushu (pulau)'],
  ['kj_juu', '十月', 'じゅうがつ', 'Oktober'],
  ['kj_juu', '十一', 'じゅういち', 'sebelas'],
  ['kj_nichi', '今日', 'きょう', 'hari ini'],
  ['kj_nichi', '明日', 'あした', 'besok'],
  ['kj_getsu', '一月', 'いちがつ', 'Januari'],
  ['kj_getsu', '九月', 'くがつ', 'September'],
  ['kj_nen', '去年', 'きょねん', 'tahun lalu'],
  ['kj_nen', '来年', 'らいねん', 'tahun depan'],
  ['kj_ima', '今日', 'きょう', 'hari ini'],
  ['kj_ima', '今朝', 'けさ', 'pagi ini'],
  ['kj_ji', '時計', 'とけい', 'jam (arloji)'],
  ['kj_ji', '時間', 'じかん', 'waktu'],
  ['kj_fun', '自分', 'じぶん', 'diri sendiri'],
  ['kj_fun', '多分', 'たぶん', 'mungkin'],
  ['kj_ki', '天気', 'てんき', 'cuaca'],
  ['kj_ki', '病気', 'びょうき', 'penyakit'],
  ['kj_shita', '靴下', 'くつした', 'kaos kaki'],
  ['kj_shita', '下着', 'したぎ', 'pakaian dalam'],
  ['kj_hito', '一人', 'ひとり', 'satu orang'],
  ['kj_hito', '二人', 'ふたり', 'dua orang'],
  ['kj_ko', '双子', 'ふたご', 'anak kembar'],
  ['kj_ko', '調子', 'ちょうし', 'kondisi'],
  ['kj_te', '切手', 'きって', 'perangko'],
  ['kj_te', '上手', 'じょうず', 'pintar'],
  ['kj_ookii', '大丈夫', 'だいじょうぶ', 'tidak apa-apa'],
  ['kj_ookii', '大会', 'たいかい', 'kejuaraan'],
  ['kj_iku', '旅行', 'りょこう', 'jalan-jalan'],
  ['kj_iku', '飛行機', 'ひこうき', 'pesawat'],
  ['kj_kuru', '来週', 'らいしゅう', 'minggu depan'],
  ['kj_kuru', '来月', 'らいげつ', 'bulan depan'],
  ['kj_au', '会議', 'かいぎ', 'rapat'],
  ['kj_au', '会社員', 'かいしゃいん', 'pegawai perusahaan'],
  ['kj_kaku', '図書館', 'としょかん', 'perpustakaan'],
  ['kj_kaku', '葉書', 'はがき', 'kartu pos'],
  ['kj_gaku', '大学', 'だいがく', 'universitas'],
  ['kj_gaku', '学校', 'がっこう', 'sekolah'],
  ['kj_sei', '学生', 'がくせい', 'mahasiswa'],
  ['kj_sei', '誕生日', 'たんじょうび', 'ulang tahun'],
  ['kj_saki', '先生', 'せんせい', 'guru'],
  ['kj_saki', '先月', 'せんげつ', 'bulan lalu'],
  ['kj_nani', '何故', 'なぜ', 'mengapa'],
  ['kj_nani', '何日', 'なんにち', 'tanggal berapa'],
  ['kj_hon', '一本', 'いっぽん', 'satu batang'],
  ['kj_hon', '三本', 'さんぼん', 'tiga batang'],
  ['kj_kuruma', '自転車', 'じてんしゃ', 'sepeda'],
  ['kj_kuruma', '自動車', 'じどうしゃ', 'mobil'],
  ['kj_den', '電車', 'でんしゃ', 'kereta listrik'],
  ['kj_den', '電灯', 'でんとう', 'lampu listrik'],
  ['kj_ato', '明後日', 'あさって', 'besok lusa'],
  ['kj_ato', '最後', 'さいご', 'terakhir'],
  ['kj_mai', '毎朝', 'まいあさ', 'setiap pagi'],
  ['kj_mai', '毎晩', 'まいばん', 'setiap malam'],
  ['kj_shuu', '先週', 'せんしゅう', 'minggu lalu'],
  ['kj_shuu', '今週', 'こんしゅう', 'minggu ini'],
  ['kj_haha', '祖母', 'そぼ', 'nenek'],
  ['kj_haha', '叔母', 'おば', 'bibi'],
  ['kj_hana', '花瓶', 'かびん', 'vas bunga'],
  ['kj_hana', '花屋', 'はなや', 'toko bunga'],
  ['kj_chichi', '祖父', 'そふ', 'kakek'],
  ['kj_chichi', '叔父', 'おじ', 'paman'],
  ['kj_hyaku', '百貨店', 'ひゃっかてん', 'toko serba ada'],
  ['kj_sen', '千葉', 'ちば', 'Chiba (prefektur)'],
  ['kj_man', '万一', 'まんいち', 'kalau-kalau'],
  ['kj_ka', '火花', 'ひばな', 'percikan api'],
  ['kj_sui', '水分', 'すいぶん', 'kadar air'],
  ['kj_han', '半島', 'はんとう', 'semenanjung'],
  ['kj_yama', '登山', 'とざん', 'mendaki gunung'],
  ['kj_nishi', '東西', 'とうざい', 'timur dan barat'],
  ['kj_ue', '上着', 'うわぎ', 'jaket'],
  ['kj_naka', '中学校', 'ちゅうがっこう', 'SMP'],
  ['kj_soto', '屋外', 'おくがい', 'luar ruangan'],
  ['kj_yasui', '安易', 'あんい', 'gampang / mudah'],
  ['kj_atarashii', '新人', 'しんじん', 'pendatang baru'],
  ['kj_shiro', '白鳥', 'はくちょう', 'angsa'],
  ['kj_hanasu', '童話', 'どうわ', 'dongeng'],
  ['kj_kou', '校則', 'こうそく', 'peraturan sekolah'],
  ['kj_kuni', '中国', 'ちゅうごく', 'Tiongkok'],
  ['kj_sha', '入社', 'にゅうしゃ', 'masuk kerja'],
  ['kj_mae', '前半', 'ぜんはん', 'paruh pertama'],
  ['kj_michi', '道場', 'どうじょう', 'dojo'],
];

// ---- verifikasi ----
const errors = [];
for (const [id, w, k, m] of ADD) {
  const node = notes[id];
  if (!node) { errors.push(`id tidak ada: ${id}`); continue; }
  const kana = jmForm.get(w);
  if (!kana) { errors.push(`${w}: tidak ada di JMdict`); continue; }
  if (!kana.includes(k)) errors.push(`${w}: bacaan "${k}" tidak cocok [${kana.join(', ')}]`);
  if (!m?.trim()) errors.push(`${w}: arti kosong`);
  if (node.ex.some((e) => e.w === w)) errors.push(`${id}: "${w}" duplikat`);
}
if (errors.length) {
  console.error('GAGAL:');
  errors.forEach((e) => console.error('  ✗ ' + e));
  process.exit(1);
}

let added = 0;
for (const [id, w, k, m] of ADD) { notes[id].ex.push({ w, k, m }); added++; }
writeFileSync(notesPath, JSON.stringify(notes, null, 2) + '\n');

const dist = {};
for (const [id, v] of Object.entries(notes)) {
  if (id === '_readme') continue;
  const c = (v.ex || []).length;
  dist[c] = (dist[c] || 0) + 1;
}
console.log('ditambahkan:', added);
console.log('distribusi:', JSON.stringify(dist));
const under = Object.entries(notes).filter(([id, v]) => id !== '_readme' && (v.ex || []).length < 4);
console.log('masih <4:', under.length, under.map(([id, v]) => id + '(' + v.ex.length + ')').join(' '));
