// Terjemahkan `pola` (rumus) dari Indonesia ke Inggris.
//
// Kenapa aman diotomatiskan: isi `pola` bukan kalimat, tapi RUMUS struktural
// seperti "tempat + で + kata kerja". Kosakatanya cuma ~60 istilah tata bahasa,
// jadi bisa dipetakan satu-satu.
//
// Yang TIDAK boleh: menerjemahkan `desc` (penjelasan naratif) dengan cara ini —
// itu harus ditulis tangan, karena nada dan nuansanya penting.
//
// ⚠️ URUTAN PENTING. Bahasa Indonesia menaruh keterangan SETELAH kata benda
// ("tempat spesifik"), Inggris SEBELUM ("specific place"). Jadi frasa
// terbalik harus dipetakan dulu sebelum aturan kata tunggal, kalau tidak
// hasilnya "time specific" yang terdengar aneh.
import { readFileSync, writeFileSync } from 'node:fs';

const PHRASES = [
  // ── frasa terbalik: ID menerangkan di belakang, EN di depan ──────────────
  ['kata kerja bentuk negatif', 'negative verb form'],
  ['kata kerja bentuk lampau', 'past verb form'],
  ['kata kerja bentuk positif', 'positive verb form'],
  ['tempat spesifik', 'specific place'],
  ['waktu spesifik', 'specific time'],
  ['titik awal', 'starting point'],
  ['titik akhir', 'ending point'],
  ['batas akhir', 'end limit'],
  ['langkah pertama', 'first step'],
  ['langkah kedua', 'second step'],
  ['kegiatan utama', 'main activity'],
  ['kegiatan berikutnya', 'next activity'],
  ['tindakan berikutnya', 'next action'],
  ['kalimat berlawanan', 'contrasting sentence'],
  ['kalimat tambahan', 'additional sentence'],
  ['kalimat ajakan/permulaan', 'invitation/opening sentence'],
  ['bicara kasual', 'casual speech'],
  ['sifat negatif', 'negative adjective'],
  ['kata kerja negatif', 'negative verb'],
  ['kata kerja utama', 'main verb'],
  ['kata kerja positif', 'positive verb'],
  ['bentuk negatif', 'negative form'],
  ['bentuk positif', 'positive form'],
  ['bentuk lampau', 'past form'],
  ['bentuk biasa', 'plain form'],
  ['bentuk kasual', 'casual form'],
  ['bentuk kamus', 'dictionary form'],
  ['B milik A', 'B belonging to A'],

  // ── istilah bentuk kata kerja ───────────────────────────────────────────
  ['bentuk て', 'te-form'],
  ['bentuk ない', 'nai-form'],
  ['bentuk た', 'ta-form'],
  ['bentuk masu', 'masu form'],

  // ── kelas kata ──────────────────────────────────────────────────────────
  ['kata kerja', 'verb'],
  ['kata benda', 'noun'],
  ['kata sifat-i', 'i-adjective'],
  ['kata sifat-na', 'na-adjective'],
  ['kata sifat', 'adjective'],
  ['sifat-i', 'i-adjective'],
  ['sifat-na', 'na-adjective'],
  ['verb/sifat', 'verb/adjective'],
  ['kata kerja/sifat', 'verb/adjective'],
  ['kata kerja/kata sifat', 'verb/adjective'],

  // ── istilah lain ────────────────────────────────────────────────────────
  ['kalimat', 'sentence'],
  ['kegiatan', 'activity'],
  ['tindakan', 'action'],
  ['komentar', 'comment'],
  ['pemberi', 'giver'],
  ['penerima', 'receiver'],
  ['pengganti', 'alternative'],
  ['berlawanan', 'contrast'],
  ['permulaan', 'opening'],
  ['berikutnya', 'next'],
  ['kelompok', 'group'],
  ['tambahan', 'additional'],
  ['pilihan', 'choice'],
  ['akibat', 'result'],
  ['sebab', 'reason'],
  ['cakupan', 'range'],
  ['spesifik', 'specific'],
  ['jumlah', 'quantity'],
  ['tempat', 'place'],
  ['waktu', 'time'],
  ['topik', 'topic'],
  ['objek', 'object'],
  ['orang', 'person'],
  ['hewan', 'animal'],
  ['tanaman', 'plant'],
  ['benda', 'thing'],
  ['milik', 'possession'],
  ['titik', 'point'],
  ['batas', 'limit'],
  ['langkah', 'step'],
  ['akhir', 'end'],
  ['awal', 'start'],
  ['pertama', 'first'],
  ['kedua', 'second'],
  ['utama', 'main'],
  ['negatif', 'negative'],
  ['positif', 'positive'],
  ['lampau', 'past'],
  ['biasa', 'plain'],
  ['kasual', 'casual'],
  ['ajakan', 'invitation'],
  ['bahasa', 'language'],
  ['tanpa', 'without'],
  ['buang', 'drop'],
  ['alat', 'tool'],
  ['bicara', 'speech'],
  ['dalam', 'in'],
  ['dari', 'from'],
  ['kata', 'word'],
];

export function polaToEnglish(pola) {
  if (!pola) return '';
  let out = pola;
  for (const [id, en] of PHRASES) {
    out = out.replace(new RegExp(id.replace(/[/]/g, '\\/'), 'gi'), en);
  }
  return out;
}

if (process.argv[1]?.endsWith('translate-pola.mjs')) {
  const dump = JSON.parse(readFileSync('.hermes/_notes-dump.json', 'utf8'));
  const out = {};
  for (const e of dump) out[`${e.src}:${e.id}`] = polaToEnglish(e.pola);
  writeFileSync('.hermes/_pola-en.json', JSON.stringify(out, null, 1));

  // cek sisa kata Indonesia
  const ID = ['kata', 'benda', 'kerja', 'sifat', 'tempat', 'waktu', 'orang', 'kalimat',
    'bentuk', 'objek', 'topik', 'jumlah', 'dalam', 'dari', 'tanpa', 'akhir', 'awal',
    'utama', 'pertama', 'kedua', 'sebab', 'akibat', 'langkah', 'titik', 'batas',
    'milik', 'kegiatan', 'tindakan', 'pilihan', 'cakupan', 'spesifik', 'kelompok',
    'pemberi', 'penerima', 'berlawanan', 'tambahan', 'berikutnya', 'negatif',
    'positif', 'lampau', 'biasa', 'kasual', 'ajakan', 'bahasa', 'alat', 'bicara',
    'buang', 'permulaan', 'komentar', 'hewan', 'tanaman', 'pengganti'];
  const sisa = [];
  for (const [k, v] of Object.entries(out)) {
    const bad = (v.match(/[a-zA-Z]+/g) || []).filter((w) => ID.includes(w.toLowerCase()));
    if (bad.length) sisa.push(`${k}: ${v}`);
  }
  console.log(`pola diterjemahkan: ${Object.keys(out).length}`);
  console.log(`masih ada kata Indonesia: ${sisa.length}`);
  sisa.slice(0, 10).forEach((s) => console.log('  ✗', s));
}
