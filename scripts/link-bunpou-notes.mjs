// Petakan tiap 文型 buku ke penjelasannya, supaya halaman baca bisa menampilkan
// "pola + kenapa begitu" — bukan cuma kalimat mentah dari buku.
//
// Sumber penjelasan:
//   src/data/grammarNotes.json  -> 52 pola yang sudah ada (dari bank grammar)
//   src/data/bunpouExtra.json   -> 5 pola yang belum ada (bab 3, 20, 22, 25)
//
// Kenapa dipetakan manual per nomor 文型, bukan dicocokkan otomatis: teks 文型 di
// buku tidak memuat id grammar. Mencocokkan lewat kata kunci gampang salah
// (mis. に muncul di 5 pola berbeda dengan arti berbeda).
import { readFileSync, writeFileSync } from 'node:fs';

const curriculum = JSON.parse(readFileSync('src/data/curriculum.json', 'utf8'));

// bab -> { nomor 文型 : kunci penjelasan }
// kunci diawali "g:" = grammarNotes.json, "x:" = bunpouExtra.json
const MAP = {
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

const errors = [];
let linked = 0;
let total = 0;

for (const ch of curriculum.chapters) {
  const m = MAP[ch.chapter];
  if (!m) { errors.push(`bab ${ch.chapter}: tidak ada di MAP`); continue; }

  ch.bunpou = ch.bunpou.map((b) => {
    total++;
    const key = m[b.no];
    if (!key) {
      errors.push(`bab ${ch.chapter} 文型 ${b.no}: tidak dipetakan`);
      return b;
    }
    linked++;
    return { ...b, note: key };   // "g:xxx" atau "x:xxx"
  });
}

if (errors.length) {
  console.error('GAGAL:');
  errors.forEach((e) => console.error('  ✗ ' + e));
  process.exit(1);
}

writeFileSync('src/data/curriculum.json', JSON.stringify(curriculum, null, 1));
console.log('文型 dipetakan:', linked, '/', total);
