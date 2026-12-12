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

const BUNPOU_NOTE_MAP = {
  1: { 1: 'g:g_wa_topic', 2: 'g:g_wa_topic', 3: 'g:g_wa_topic', 4: 'g:g_mo_also' },
  2: { 1: 'g:g_no_possession', 2: 'g:g_no_possession', 3: 'g:g_no_possession' },
  3: { 1: 'x:g_koko_soko_asoko', 2: 'x:g_koko_soko_asoko' },
  4: { 1: 'g:g_ni_time', 2: 'g:g_ni_time', 3: 'g:g_adj_past' },
  5: { 1: 'g:g_ni_destination', 2: 'g:g_de_tool', 3: 'g:g_to_with' },
  6: { 1: 'g:g_wo_object', 2: 'g:g_de_place', 3: 'g:g_masenka_invite', 4: 'g:g_mashou_let' },
  7: { 1: 'g:g_de_tool', 2: 'g:g_ageru_present', 3: 'g:g_morau_present', 4: 'g:g_mou_done' },
  8: { 1: 'g:g_adv_naadj', 2: 'g:g_adv_iadj', 3: 'g:g_adv_naadj', 4: 'g:g_adv_iadj' },
  9: { 1: 'g:g_ga_suki', 2: 'g:g_ga_suki', 3: 'g:g_dakara_because' },
  10: { 1: 'g:g_ga_exist', 2: 'g:g_ga_exist', 3: 'g:g_ga_exist', 4: 'g:g_ga_exist' },
  11: { 1: 'g:g_ni_freq', 2: 'g:g_ni_freq' },
  12: { 1: 'g:g_adj_past', 2: 'g:g_adj_past', 3: 'g:g_yori_than', 4: 'g:g_ichiban' },
  13: { 1: 'g:g_tai_want', 2: 'g:g_tai_want', 3: 'g:g_ni_purpose' },
  14: { 1: 'g:g_tekudasai_please', 2: 'g:g_mashou_let', 3: 'g:g_teiru_ing' },
  15: { 1: 'g:g_temoii_may', 2: 'g:g_teiru_ing' },
  16: { 1: 'g:g_tekara_after', 2: 'g:g_tekara_after', 3: 'g:g_adv_iadj', 4: 'g:g_adv_iadj' },
  17: { 1: 'g:g_naidekudasai', 2: 'g:g_nakerebanaranai', 3: 'g:g_nakerebanaranai' },
  18: { 1: 'g:g_koto_dekiru', 2: 'g:g_koto_dekiru', 3: 'g:g_maeni' },
  19: { 1: 'g:g_takotogaaru', 2: 'g:g_tari', 3: 'g:g_narimasu' },
  20: { 1: 'x:g_futsuu_kei', 2: 'x:g_futsuu_kei', 3: 'x:g_futsuu_kei', 4: 'x:g_futsuu_kei' },
  21: { 1: 'g:g_tsumori', 2: 'g:g_tsumori', 3: 'g:g_tsumori' },
  22: { 1: 'x:g_meishi_shuushoku', 2: 'x:g_meishi_shuushoku', 3: 'x:g_meishi_shuushoku', 4: 'x:g_meishi_shuushoku' },
  23: { 1: 'g:g_toki_when', 2: 'g:g_toki_when' },
  24: { 1: 'g:g_tearimasu', 2: 'g:g_tearimasu', 3: 'g:g_tearimasu', 4: 'g:g_tearimasu' },
  25: { 1: 'x:g_tara', 2: 'x:g_temo' },
};

const grammarIds = new Set(grammar.map((g) => g.id));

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
  const bunpou = p.bunpou.map((b) => {
    const key = noteMap[b.no];
    if (!key) { errors.push(`bab ${n} 文型 ${b.no}: belum dipetakan ke penjelasan`); return b; }
    return { ...b, note: key };
  });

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
