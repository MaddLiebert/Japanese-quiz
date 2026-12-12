// Ganti semua `navigate(-1)` mentah dengan goBackOr(navigate, fallback).
//
// KENAPA: navigate(-1) tanpa cek riwayat bikin tombol back "nyangkut" kalau
// user membuka halaman langsung (bookmark / refresh / tautan bersama) — saat
// itu history.state.idx = 0 dan tidak ada entri untuk dimunduri.
//
// Script ini:
//   1. menentukan fallback yang masuk akal per file (halaman induknya)
//   2. menambah import goBackOr kalau belum ada
//   3. mengganti navigate(-1) -> goBackOr(navigate, '<fallback>')
//   4. melaporkan file yang perlu dicek manual
import { readFileSync, writeFileSync } from 'node:fs';

// fallback per file = halaman induk yang paling logis
const FALLBACK = {
  'src/features/leaderboard/Leaderboard.jsx': '/',
  'src/features/quiz/MondaiChapterFlow.jsx': '/mondai',
  'src/features/social/Friends.jsx': '/profile',
  'src/pages/AnimeCheckpoint.jsx': '/',
  'src/pages/AnimeClaw.jsx': '/',
  'src/pages/AnimeHistory.jsx': '/',
  'src/pages/AnimePractice.jsx': '/',
  'src/pages/AnimeShop.jsx': '/',
  'src/pages/Codex.jsx': '/',
  'src/pages/CyberpunkHistory.jsx': '/',
  'src/pages/EdoHistory.jsx': '/',
  'src/pages/HakoneCheckpoint.jsx': '/',
  'src/pages/HeianHistory.jsx': '/',
  'src/pages/KokkaiCheckpoint.jsx': '/',
  'src/pages/Learn.jsx': '/',
  'src/pages/MeijiHistory.jsx': '/',
  'src/pages/Neologism.jsx': '/',
  'src/pages/OwariCheckpoint.jsx': '/',
  'src/pages/Practice.jsx': '/',
  'src/pages/Review.jsx': '/',
  'src/pages/Settings.jsx': '/',
  'src/pages/ShowaHistory.jsx': '/',
  'src/pages/SotsugyoCheckpoint.jsx': '/',
  'src/pages/Speaking.jsx': '/',
  'src/pages/Typing.jsx': '/',
  'src/pages/Writing.jsx': '/',
};

const hasil = { diubah: [], dilewati: [], gagal: [] };

for (const [file, fallback] of Object.entries(FALLBACK)) {
  let src;
  try { src = readFileSync(file, 'utf8'); } catch { hasil.gagal.push(`${file}: tidak bisa dibaca`); continue; }

  if (!src.includes('navigate(-1)')) { hasil.dilewati.push(file); continue; }

  const jumlah = (src.match(/navigate\(-1\)/g) || []).length;

  // 1. import goBackOr — hitung kedalaman relatif dari src/features/profile/
  const kedalaman = file.split('/').length - 1; // src/pages/X.jsx = 2
  let rel;
  if (file.startsWith('src/pages/')) rel = '../features/profile/backNav';
  else if (file.startsWith('src/features/')) {
    const sisa = file.split('/').slice(2, -1).length; // features/<dir>/...
    rel = (sisa === 0 ? './' : '../'.repeat(sisa)) + '../profile/backNav';
  } else rel = '../features/profile/backNav';

  // sederhanakan: dari file ke src/features/profile/backNav
  const dariDir = file.split('/').slice(0, -1).join('/');
  const target = 'src/features/profile/backNav';
  const naik = dariDir.split('/').length - target.split('/').length;
  rel = (naik > 0 ? '../'.repeat(naik) : './') + 'profile/backNav';

  if (!src.includes('goBackOr')) {
    // sisipkan setelah import terakhir
    const baris = src.split('\n');
    let idx = -1;
    for (let i = 0; i < baris.length; i++) if (/^import .*;$/.test(baris[i].trim())) idx = i;
    if (idx < 0) { hasil.gagal.push(`${file}: tidak ada baris import`); continue; }
    baris.splice(idx + 1, 0, `import { goBackOr } from "${rel}";`);
    src = baris.join('\n');
  }

  // 2. ganti pemakaian
  src = src.replace(/navigate\(-1\)/g, `goBackOr(navigate, "${fallback}")`);

  writeFileSync(file, src);
  hasil.diubah.push(`${file} (${jumlah}x, fallback ${fallback})`);
}

console.log(`diubah  : ${hasil.diubah.length}`);
hasil.diubah.forEach((h) => console.log('  ✓ ' + h));
if (hasil.dilewati.length) {
  console.log(`\ndilewati (tidak ada navigate(-1)): ${hasil.dilewati.length}`);
}
if (hasil.gagal.length) {
  console.log(`\nGAGAL: ${hasil.gagal.length}`);
  hasil.gagal.forEach((g) => console.log('  ✗ ' + g));
}
