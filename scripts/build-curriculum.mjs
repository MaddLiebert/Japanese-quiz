// Bangun curriculum.json — satu sumber kebenaran untuk 25 bab MNN I.
//
// Menggabungkan tiga sumber yang sudah divalidasi:
//   .hermes/mnn-parsed.json  -> 文型, 例文, 会話 (dibaca dari buku utama)
//   .hermes/mnn-vocab.json   -> 語彙 (dibaca dari buku terjemahan)
//   src/data/grammar.json    -> untuk memetakan 文型 ke id grammar yang ada
//
// Kenapa satu file: hari ini ada syllabus.json DAN mondai-chapters.json yang
// mendeskripsikan 25 bab yang sama dengan judul berbeda. Dua sumber = pasti drift.
import { readFileSync, writeFileSync } from 'node:fs';

const parsed = JSON.parse(readFileSync('.hermes/mnn-parsed.json', 'utf8'));
const vocab = JSON.parse(readFileSync('.hermes/mnn-vocab.json', 'utf8'));
const grammar = JSON.parse(readFileSync('src/data/grammar.json', 'utf8'));
const mondai = JSON.parse(readFileSync('src/data/mondai.json', 'utf8'));

// --- judul bab dari 目次 buku (bukan dari syllabus.json lama yang salah) ---
const TITLES = {
  1: 'Watashi wa ~ desu',
  2: 'Kore wa ~ desu',
  3: 'Koko wa ~ desu',
  4: 'Nanji desu ka',
  5: '~ e ikimasu',
  6: '~ o shimasu',
  7: 'Dougu de ~ shimasu',
  8: 'Kirei desu / Takai desu',
  9: '~ ga suki desu',
  10: '~ ga arimasu / imasu',
  11: 'Hitotsu kudasai',
  12: '~ yori ~ no hou ga ~ desu',
  13: '~ ga hoshii desu / ~ tai desu',
  14: '~ te kudasai',
  15: '~ te mo ii desu',
  16: '~ te, ~ te, ~ masu',
  17: '~ nai de kudasai',
  18: '~ koto ga dekimasu',
  19: '~ ta koto ga arimasu',
  20: 'Futsuu-kei (Plain Form)',
  21: '~ to omoimasu',
  22: 'Noun + clause (relative)',
  23: '~ toki / ~ to',
  24: '~ te agemasu / te moraimasu',
  25: '~ tara / ~ te mo',
};

const TITLES_ID = {
  1: 'Perkenalan Diri',
  2: 'Ini / Itu (kore, sore, are)',
  3: 'Di Sini / Di Sana',
  4: 'Jam & Waktu',
  5: 'Pergi ke Suatu Tempat',
  6: 'Melakukan Sesuatu',
  7: 'Alat & Memberi-Menerima',
  8: 'Kata Sifat',
  9: 'Kesukaan & Kemampuan',
  10: 'Keberadaan Benda & Orang',
  11: 'Kata Bantu Bilangan',
  12: 'Perbandingan',
  13: 'Keinginan & Niat',
  14: 'Meminta Bantuan (te kudasai)',
  15: 'Izin & Larangan',
  16: 'Menyambung Kegiatan',
  17: 'Larangan & Kewajiban',
  18: 'Kemampuan & Hobi',
  19: 'Pengalaman & Perubahan',
  20: 'Bentuk Kasual (Plain Form)',
  21: 'Pendapat & Dugaan',
  22: 'Menerangkan Kata Benda',
  23: 'Waktu & Sebab-Akibat',
  24: 'Memberi & Menerima Jasa',
  25: 'Pengandaian (tara / te mo)',
};

// Judul versi Inggris. Sebelumnya hanya ada TITLES (romaji) + TITLES_ID
// (Indonesia), jadi saat bahasa = Inggris subtitle tetap Indonesia — bug yang
// sama seperti penjelasan pola.
const TITLES_EN = {
  1: 'Introducing Yourself',
  2: 'This / That (kore, sore, are)',
  3: 'Here / There',
  4: 'Telling Time',
  5: 'Going to a Place',
  6: 'Doing Something',
  7: 'Tools & Giving-Receiving',
  8: 'Adjectives',
  9: 'Likes & Ability',
  10: 'Existence of Things & People',
  11: 'Counters',
  12: 'Comparison',
  13: 'Desire & Intention',
  14: 'Making Requests (te kudasai)',
  15: 'Permission & Prohibition',
  16: 'Linking Actions',
  17: 'Prohibition & Obligation',
  18: 'Ability & Hobbies',
  19: 'Experience & Change',
  20: 'Casual Form (Plain Form)',
  21: 'Opinions & Conjecture',
  22: 'Modifying Nouns',
  23: 'Time & Cause-Effect',
  24: 'Giving & Receiving Favours',
  25: 'Conditionals (tara / te mo)',
};

// --- peta 文型 buku -> id grammar.json yang sudah ada -------------------------
// Hanya dipakai kalau polanya benar-benar sama. Yang tidak ada padanannya
// dibiarkan kosong (grammarIds: []) supaya jelas mana yang perlu dibuat baru.
const BUNPOU_TO_GRAMMAR = {
  1: ['g_wa_topic', 'g_mo_also', 'g_no_possession'],
  2: ['g_no_possession'],
  3: [],
  4: ['g_ni_time', 'g_kara_from', 'g_made_until'],
  5: ['g_ni_destination', 'g_de_tool', 'g_to_with'],
  6: ['g_wo_object', 'g_de_place', 'g_masenka_invite', 'g_mashou_let'],
  7: ['g_de_tool', 'g_ageru_present', 'g_morau_present', 'g_mou_done'],
  8: ['g_adj_past', 'g_adv_iadj', 'g_adv_naadj'],
  9: ['g_ga_suki', 'g_dakara_because'],
  10: ['g_ga_exist', 'g_ya_list'],
  11: ['g_ni_freq', 'g_dake_only'],
  12: ['g_adj_past', 'g_adj_pastneg', 'g_na_past', 'g_na_pastneg', 'g_yori_than', 'g_houga', 'g_ichiban', 'g_dochira'],
  13: ['g_tai_want', 'g_ni_purpose'],
  14: ['g_tekudasai_please', 'g_teiru_ing'],
  15: ['g_temoii_may', 'g_tewaike_mustnot'],
  16: ['g_tekara_after'],
  17: ['g_naidekudasai', 'g_nakerebanaranai'],
  18: ['g_koto_dekiru', 'g_maeni'],
  19: ['g_takotogaaru', 'g_tari', 'g_narimasu'],
  20: [],
  21: ['g_tsumori'],
  22: [],
  23: ['g_toki_when'],
  24: ['g_tearimasu'],
  25: [],
};

// Peta 文型 buku -> penjelasan pola.
//
// BUG YANG DIKUNCI (ditemukan saat kuis bab diuji): peta lama asal tempel.
//   bab 2  #1 これは 辞書です。          → の (padahal tidak ada の di kalimat)
//   bab 4  #3 わたしは きのう 勉強しました。 → かった (itu ました, bukan kata sifat)
//   bab 8  #1 桜は きれいです。          → に + kata kerja (adverb, bukan sifat)
//   bab 11 #1 テーブルが 7つ あります。   → に frekuensi (ini kata bantu bilangan)
//   bab 16 #1 して、… 浴びて、…         → てから (tidak ada てから di kalimat)
//   bab 24 #1..#4 ぜんぶ              → てあります (ini てあげる/もらう/くれる!)
//
// Akibatnya: halaman baca menampilkan penjelasan yang SALAH, dan kuis 文型
// melewati 26 soal karena polanya tidak ditemukan di kalimat.
//
// Aturan sekarang: tiap entri harus lulus audit `scripts/audit-bunpou-map.mjs`
// (pola note benar-benar muncul di kalimat) — kecuali note yang pola-nya memang
// tidak punya penanda teks (dikonfirmasi manual, lihat KOSONG_DISENGAJA).
const BUNPOU_NOTE_MAP = {
  1: { 1: 'g:g_wa_topic', 2: 'x:g_ja_arimasen', 3: 'g:g_wa_topic', 4: 'g:g_mo_also' },
  2: { 1: 'x:g_kore_sore_are', 2: 'g:g_no_possession', 3: 'g:g_no_possession' },
  3: { 1: 'x:g_koko_soko_asoko', 2: 'x:g_koko_soko_asoko' },
  4: { 1: 'x:g_time_desu', 2: 'g:g_ni_time', 3: 'g:g_mashita_past' },
  5: { 1: 'g:g_ni_destination', 2: 'g:g_de_tool', 3: 'g:g_to_with' },
  6: { 1: 'g:g_wo_object', 2: 'g:g_de_place', 3: 'g:g_masenka_invite', 4: 'g:g_mashou_let' },
  7: { 1: 'g:g_de_tool', 2: 'g:g_ageru_present', 3: 'g:g_receive_morau', 4: 'g:g_mou_done' },
  8: { 1: 'x:g_na_adj_desu', 2: 'x:g_i_adj_desu', 3: 'x:g_na_adj_noun', 4: 'x:g_i_adj_noun' },
  9: { 1: 'g:g_ga_suki', 2: 'g:g_ga_suki', 3: 'g:g_dakara_so' },
  10: { 1: 'g:g_ga_exist', 2: 'g:g_ga_exist', 3: 'x:g_arimasu_topic', 4: 'x:g_arimasu_topic' },
  11: { 1: 'x:g_counter', 2: 'x:g_duration' },
  12: { 1: 'g:g_na_past', 2: 'g:g_adj_past', 3: 'g:g_yori_than', 4: 'g:g_ichiban' },
  13: { 1: 'g:g_ga_desire', 2: 'g:g_tai_want', 3: 'g:g_ni_purpose' },
  14: { 1: 'g:g_tekudasai_please', 2: 'g:g_mashouka_offer', 3: 'g:g_teiru_ing' },
  15: { 1: 'g:g_temoii_may', 2: 'g:g_teiru_ing' },
  16: { 1: 'x:g_te_connect', 2: 'g:g_tekara_after', 3: 'x:g_wa_ga', 4: 'x:g_adj_te' },
  17: { 1: 'g:g_naidekudasai', 2: 'g:g_nakerebanaranai', 3: 'g:g_nakutemo_neednot' },
  18: { 1: 'g:g_koto_dekiru', 2: 'g:g_koto2', 3: 'g:g_maeni' },
  19: { 1: 'g:g_takotogaaru', 2: 'g:g_tari', 3: 'g:g_narimasu' },
  20: { 1: 'x:g_futsuu_kei', 2: 'x:g_futsuu_kei', 3: 'x:g_futsuu_kei', 4: 'x:g_futsuu_kei' },
  21: { 1: 'x:g_to_omoimasu', 2: 'x:g_to_iimashita', 3: 'x:g_deshou' },
  22: { 1: 'x:g_meishi_shuushoku', 2: 'x:g_meishi_shuushoku', 3: 'x:g_meishi_shuushoku', 4: 'x:g_meishi_shuushoku' },
  23: { 1: 'g:g_toki_when', 2: 'x:g_to_conditional' },
  24: { 1: 'g:g_giveme_kureru', 2: 'x:g_te_moraimasu', 3: 'x:g_te_kuremasu', 4: 'x:g_te_agemasu' },
  25: { 1: 'x:g_tara', 2: 'x:g_temo' },
};

const grammarIds = new Set(grammar.map((g) => g.id));

// --- polaritas 文型 (positif / negatif) -------------------------------------
// Buku MNN menulis 文型 sebagai daftar biasa tanpa mengelompokkan positif /
// negatif. Akibatnya bab yang memang mengajarkan bentuk negatif (bab 1 #2
// じゃ ありません, bab 17 semuanya, bab 25 #1 出かけません) tercampur dengan
// yang positif dan tidak kelihatan mana yang negatif.
//
// Peta di bawah ditulis MANUAL dari teks 文型 buku — bukan tebakan regex.
// Semua nomor yang tidak tercantum = positif.
const BUNPOU_NEGATIF = {
  1: [2],            // 学生じゃ ありません
  6: [3],            // 行きませんか (bentuk negatif, isinya ajakan)
  17: [1, 2, 3],     // ないでください / なければなりません / なくてもいいです
  20: [1],           // 来なかった (bentuk biasa negatif)
  22: [4],           // 時間が ありません
  25: [1],           // 雨が 降ったら、出かけません
};

// --- pola negatif yang diambil dari 例文 -----------------------------------
// Bab yang 文型-nya TIDAK memuat bentuk negatif, tapi 例文 bab itu memakainya.
// Teks = potongan PERSIS dari 例文 bab itu (tanpa mengarang kalimat baru);
// `ref` = nomor 例文 asalnya, supaya bisa diaudit.
//
// Bab yang buku-nya memang tidak punya bentuk negatif sama sekali (3, 7, 11,
// 16, 24) SENGAJA tidak diberi entri — permintaan user: kalau bab itu tidak
// punya pola negatif, jangan ditambahkan.
const BUNPOU_NEGATIF_DARI_REIBUN = {
  2: [{ ref: 7, text: 'わたしのじゃ ありません。', note: 'x:g_ja_arimasen' }],
  4: [
    { ref: 6, text: '働きません。', note: 'g:g_masen_neg' },
    { ref: 7, text: '勉強しませんでした。', note: 'g:g_masendeshita' },
  ],
  5: [{ ref: 2, text: 'どこ［へ］も 行きませんでした。', note: 'g:g_masendeshita' }],
  6: [
    { ref: 1, text: '飲みません。', note: 'g:g_masen_neg' },
    { ref: 3, text: '何も 食べませんでした。', note: 'g:g_masendeshita' },
  ],
  8: [
    { ref: 2, text: '有名じゃ ありません。', note: 'x:g_ja_arimasen' },
    { ref: 3, text: '寒くないです。', note: 'x:g_adj_neg' },
  ],
  9: [
    { ref: 1, text: '好きじゃ ありません。', note: 'x:g_ja_arimasen' },
    { ref: 4, text: 'わかりません。', note: 'g:g_masen_neg' },
  ],
  10: [{ ref: 3, text: 'だれも いません。', note: 'x:g_arimasen' }],
  12: [
    { ref: 1, text: '静かじゃ ありませんでした。', note: 'g:g_na_pastneg' },
    { ref: 2, text: 'よくなかったです。', note: 'g:g_adj_pastneg' },
  ],
  13: [{ ref: 3, text: 'したくないです。', note: 'x:g_takunai' }],
  14: [{ ref: 6, text: '降って いません。', note: 'g:g_teimasen' }],
  15: [{ ref: 3, text: '遊んでは いけません。', note: 'g:g_tewaike_mustnot' }],
  18: [{ ref: 2, text: 'できません。', note: 'x:g_dekimasen' }],
  19: [{ ref: 2, text: '一度も ありません。', note: 'x:g_takotogaarimasen' }],
  20: [
    { ref: 3, text: '会わなかった。', note: 'x:g_futsuu_neg' },
    { ref: 8, text: '持って［い］ない。', note: 'x:g_futsuu_neg' },
  ],
  21: [{ ref: 2, text: '知らないと 思います。', note: 'x:g_to_omoimasu_neg' }],
  23: [{ ref: 2, text: '何も ない とき、どう しますか。', note: 'x:g_toki_neg' }],
};

// --- mondai per bab ---------------------------------------------------------
const mondaiByChapter = {};
for (const q of mondai) {
  const ch = q.chapter;
  if (!mondaiByChapter[ch]) mondaiByChapter[ch] = [];
  mondaiByChapter[ch].push(q.id);
}

// --- susun ---------------------------------------------------------------
const errors = [];
const chapters = [];

for (let n = 1; n <= 25; n++) {
  const p = parsed.chapters.find((c) => c.chapter === n);
  if (!p) { errors.push(`bab ${n}: tidak ada di hasil parse buku`); continue; }

  const words = vocab.chapters[String(n)];
  if (!words?.length) { errors.push(`bab ${n}: kosakata kosong`); continue; }

  const gids = BUNPOU_TO_GRAMMAR[n] || [];
  const badG = gids.filter((id) => !grammarIds.has(id));
  if (badG.length) errors.push(`bab ${n}: grammar id tidak ada -> ${badG.join(', ')}`);

  // Pasang kunci penjelasan ke tiap 文型 DI SINI, bukan di script terpisah.
  // Dulu langkah ini terpisah (link-bunpou-notes.mjs), dan menjalankan ulang
  // build-curriculum menghapus semua `note` tanpa peringatan — halaman baca
  // jadi kehilangan penjelasan. Sekarang satu alur, tidak bisa hilang.
  const noteMap = BUNPOU_NOTE_MAP[n] || {};
  const negBook = new Set(BUNPOU_NEGATIF[n] || []);
  const bunpou = p.bunpou.map((b) => {
    const key = noteMap[b.no];
    if (!key) { errors.push(`bab ${n} 文型 ${b.no}: belum dipetakan ke penjelasan`); return b; }
    return { ...b, note: key, polarity: negBook.has(b.no) ? 'negatif' : 'positif', source: 'buku' };
  });

  // Pola negatif yang diambil dari 例文 bab itu sendiri (lihat catatan di
  // BUNPOU_NEGATIF_DARI_REIBUN). Teksnya WAJIB potongan persis dari 例文 —
  // dicek di bawah, supaya tidak ada kalimat karangan yang lolos ke data.
  const negReibun = BUNPOU_NEGATIF_DARI_REIBUN[n] || [];
  const lastBookNo = p.bunpou.reduce((m, b) => Math.max(m, b.no), 0);
  for (const [i, item] of negReibun.entries()) {
    const asal = p.reibun.find((r) => r.no === item.ref);
    if (!asal) { errors.push(`bab ${n} negatif: 例文 ${item.ref} tidak ada`); continue; }
    if (!asal.text.includes(item.text)) {
      errors.push(`bab ${n} negatif: "${item.text}" bukan potongan 例文 ${item.ref}`);
      continue;
    }
    bunpou.push({
      no: lastBookNo + i + 1,   // nomor lanjutan, supaya tidak kembar dengan 文型 buku
      text: item.text,
      note: item.note,
      polarity: 'negatif',
      source: 'reibun',   // bukan 文型 buku — diambil dari 例文 bab ini
      ref: item.ref,
    });
  }

  chapters.push({
    chapter: n,
    id: `c${String(n).padStart(2, '0')}`,
    title: TITLES[n],
    title_id: TITLES_ID[n],
    title_en: TITLES_EN[n],
    bunpou,                    // 文型 apa adanya dari buku + kunci penjelasan
    grammarIds: gids,          // padanan id di grammar.json (bisa kosong)
    kotoba: words,             // 語彙 dari buku terjemahan
    reibun: p.reibun,          // 例文 apa adanya dari buku
    conversation: {
      title: p.kaiwaTitle,
      cd: p.cd,
      lines: p.kaiwa,
      audio: null,             // keputusan: tanpa audio dulu
    },
    video: { youtubeId: null, title: null },   // tombol tidak muncul kalau null
    mondaiIds: mondaiByChapter[n] || [],
  });
}

if (errors.length) {
  console.error('GAGAL:');
  errors.forEach((e) => console.error('  ✗ ' + e));
  process.exit(1);
}

const out = {
  _readme:
    'Kurikulum Minna no Nihongo I. Satu sumber untuk Learn, Practice, dan Mondai. ' +
    'bunpou/reibun/conversation dibaca langsung dari buku utama; kotoba dari buku terjemahan. ' +
    'Dijaga oleh src/features/kurikulum/curriculum.test.js',
  source: 'Minna no Nihongo I (3A Corporation) — dibaca manual, lihat docs/mnn-*.md',
  chapters,
};

writeFileSync('src/data/curriculum.json', JSON.stringify(out, null, 1));

// --- laporan ------------------------------------------------------------
const tot = {
  bunpou: chapters.reduce((a, c) => a + c.bunpou.length, 0),
  reibun: chapters.reduce((a, c) => a + c.reibun.length, 0),
  kotoba: chapters.reduce((a, c) => a + c.kotoba.length, 0),
  kaiwa: chapters.reduce((a, c) => a + c.conversation.lines.length, 0),
  mondai: chapters.reduce((a, c) => a + c.mondaiIds.length, 0),
};
console.log('bab:', chapters.length);
console.log('文型:', tot.bunpou, '| 例文:', tot.reibun, '| 語彙:', tot.kotoba);
console.log('会話 baris:', tot.kaiwa, '| soal mondai tersambung:', tot.mondai);
console.log('bab tanpa padanan grammar.json:',
  chapters.filter((c) => c.grammarIds.length === 0).map((c) => c.chapter).join(', '));
