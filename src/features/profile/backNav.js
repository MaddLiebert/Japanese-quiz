// backNav.js — aturan tombol "kembali" untuk SELURUH aplikasi.
//
// MASALAH YANG DIPERBAIKI (dilaporkan user: "tombol back nge-loop balik lagi"):
//
// Penyebabnya navigasi yang PUSH ke halaman yang sebenarnya sudah ada di
// riwayat. Contoh nyata di halaman kurikulum:
//
//   /learn  --klik bab-->  /kurikulum/1  --tombol kembali-->  /learn (PUSH!)
//   --klik bab-->  /kurikulum/1  --BACK browser-->  /learn
//   --BACK lagi-->  /kurikulum/1  <-- BALIK KE BAB, terasa loop
//
// Riwayatnya jadi: /learn → /kurikulum/1 → /learn → /kurikulum/1 → ...
// Tombol back browser memantul maju-mundur di antara dua halaman.
//
// ATURAN:
//   1. Tombol "kembali" di dalam aplikasi WAJIB mundur (navigate(-1)), bukan
//      push ke halaman tujuan. Kalau push, riwayat menumpuk dan back memantul.
//   2. Kalau memang tidak ada riwayat SPA (user membuka halaman langsung dari
//      tautan/bookmark/refresh — react-router menandai ini idx 0/undefined),
//      JANGAN push: pakai replace ke `fallback` supaya riwayat tetap bersih
//      dan tombol back tidak nyangkut.

// `state` = window.history.state. `idx` = indeks entri react-router dalam
// riwayat SPA; 0/absen = ini entri pertama SPA (tidak ada yang bisa dimunduri).
export const shouldGoBack = (state) => {
  const idx = state && typeof state === 'object' ? state.idx : undefined;
  return typeof idx === 'number' && idx > 0;
};

/**
 * Mundur satu langkah kalau memungkinkan; kalau tidak, ganti halaman ke
 * `fallback` TANPA menambah entri riwayat.
 *
 * @param {(to: number | string, opts?: object) => void} navigate  dari useNavigate()
 * @param {string} fallback  tujuan cadangan saat tidak ada riwayat
 */
export const goBackOr = (navigate, fallback = '/') => {
  const state = typeof window !== 'undefined' ? window.history.state : null;
  if (shouldGoBack(state)) navigate(-1);
  else navigate(fallback, { replace: true });
};
