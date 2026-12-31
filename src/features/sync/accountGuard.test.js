// accountGuard.test.js — penjaga alur TAMU vs AKUN EMAIL (keputusan pemilik
// 2026-12-21). Pola sama seperti syncEmailGuard.test.js: baca sumber sebagai
// TEKS dan kunci HAL YANG BIKIN BUG KEMBALI.
//
// Bug yang dikunci:
//   1. Tamu yang buat akun email harus menautkan email ke sesi anonimnya
//      (updateUser({ email })) — progres TIDAK hilang, akun jadi permanen.
//   2. Akun yang SUDAH punya email TIDAK boleh updateUser({ email }) —
//      itu = ganti email → Supabase kirim "Confirm your new email address".
//      (Itu penyebab user dapat email yang salah saat klik "Lupa sandi".)
//   3. Ganti akun: signInWithPassword harus membuang progres lokal akun lama
//      sebelum pull akun baru (tidak boleh ter-merge).
//   4. signOut membuang progres lokal → device kembali jadi tamu baru.
//   5. UI: tamu punya opsi "buat akun email untuk sinkron multi-device";
//      akun email menampilkan "kamu sedang menggunakan email ini → ganti akun".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(join(here, f), 'utf8');
const strip = (src) => src
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/(^|[^:])\/\/.*$/gm, '$1');

const ctx = strip(read('SyncContext.jsx'));
const auth = strip(read('AuthModal.jsx'));
const settings = strip(read('SyncSettings.jsx'));
const app = strip(readFileSync(join(here, '..', '..', 'App.jsx'), 'utf8'));

test('tamu → email: updateUser({ email }) hanya dipanggil kalau canLinkEmail', () => {
  // Dua jalur penautan: registerWithPassword & signInWithEmailLink.
  const links = ctx.match(/updateUser\s*\(\s*\{\s*email/g) || [];
  assert.ok(links.length >= 2, `harus ada ≥2 jalur tautkan email (ada ${links.length})`);
  assert.match(ctx, /canLinkEmail\s*\(/, 'tautkan email harus digerbang canLinkEmail');
  assert.match(ctx, /if\s*\(\s*userRef\.current\s*&&\s*canLinkEmail\(userRef\.current\)\s*\)/,
    'gate: hanya sesi tamu yang boleh tautkan email');
});

test('akun email: tidak boleh menautkan email lagi (balas already-signed-in)', () => {
  const hits = ctx.match(/reason:\s*'already-signed-in'/g) || [];
  assert.ok(hits.length >= 2, `register + magic link harus menolak akun email (ada ${hits.length})`);
  assert.match(auth, /already-signed-in/, 'AuthModal harus menjelaskan alasan already-signed-in');
  assert.match(auth, /Ganti akun/, 'pesan harus menunjuk ke "Ganti akun"');
});

test('ganti akun: signInWithPassword membuang progres lokal akun lama sebelum pull', () => {
  assert.match(ctx, /clearLocalProgress\s*\(/, 'harus ada clearLocalProgress');
  assert.match(ctx, /isDifferentAccount\s*\(/, 'ganti akun harus deteksi id akun berbeda');
  // clearLocalProgress dipanggil di dalam signInWithPassword (sebelum pullAndMerge).
  const i = ctx.indexOf('const signInWithPassword');
  const body = ctx.slice(i, i + 1800);
  assert.match(body, /clearLocalProgress\s*\(\)/, 'signInWithPassword harus clear dulu');
  assert.match(body, /suppressAuthEventRef/, 'listener auth tidak boleh pull dobel saat ganti akun');
});

test('signOut: progres lokal ikut dibuang (device jadi tamu baru)', () => {
  const i = ctx.indexOf('const signOut');
  const body = ctx.slice(i, i + 700);
  assert.match(body, /clearLocalProgress\s*\(\)/, 'signOut harus membuang progres lokal');
});

test('clearLocalProgress: username dipertahankan (gate first-run tidak muncul lagi)', () => {
  assert.match(ctx, /if\s*\(\s*k\s*===\s*'username'\s*\)\s*continue/,
    'username tidak boleh ikut dihapus saat ganti akun');
});

test('UI tamu: ada opsi "buat akun dengan email" untuk sinkron multi-device', () => {
  assert.match(settings, /Buat Akun dengan Email/, 'tombol buat akun email untuk tamu');
  assert.match(settings, /sinkron|multi-device|perangkat lain/i, 'penjelasan multi-device');
  assert.match(settings, /openAuth\('register'\)/, 'tombol tamu membuka tab Daftar');
  assert.match(settings, /Sudah punya akun email\? Masuk/, 'tautan masuk untuk tamu yang sudah punya akun');
});

test('UI akun email: "kamu sedang menggunakan email ini" + klik ganti akun', () => {
  assert.match(settings, /Kamu sedang menggunakan email ini/,
    'label kepemilikan email harus tampil');
  assert.match(settings, /Klik untuk ganti akun lain/, 'harus ada ajakan klik ganti akun');
  assert.match(settings, /signOut\s*\(/, 'ganti akun = signOut lalu buka login');
  assert.match(settings, /openAuth\('signin'\)/, 'setelah keluar → buka tab Masuk');
});

test('chip akun di TopControls: email → ganti akun; tamu → buat akun untuk sinkron', () => {
  assert.match(app, /ganti akun/i, 'chip email harus menawarkan ganti akun');
  assert.match(app, /Tamu · buat akun untuk sinkron/, 'chip tamu harus menawarkan buat akun');
  assert.match(app, /useSync\(\)/, 'TopControls membaca status akun dari SyncContext');
});

test('isGuest diekspos lewat context value', () => {
  assert.match(ctx, /isGuest/, 'context value harus mengekspos isGuest');
});

// ── Tamu yang sudah minta tautan konfirmasi tapi BELUM klik inbox ──────────
// Supabase mengisi `new_email` (bukan `email`) dan is_anonymous tetap true.
// UI wajib memberi tahu bahwa tinggal klik tautan + menyediakan kirim ulang,
// kalau tidak user mengira pendaftaran gagal (login → Invalid login credentials).
test('pending email: context mengekspos pendingEmail + resendPendingEmail', () => {
  assert.match(ctx, /pendingEmail:\s*pending/, 'context value harus mengekspos pendingEmail');
  assert.match(ctx, /resendPendingEmail/, 'harus ada jalur kirim ulang tautan konfirmasi');
  assert.match(ctx, /type:\s*'email_change'/, 'kirim ulang memakai tipe email_change');
});

test('pending email: updateUser menyimpan user terbaru supaya new_email terbaca', () => {
  assert.match(ctx, /if\s*\(\s*data\?\.user\s*\)\s*\{\s*userRef\.current\s*=\s*data\.user/,
    'updateUser harus menyimpan data.user → new_email langsung terbaca UI');
});

test('pending email: SyncSettings menampilkan "klik tautan" + tombol kirim ulang', () => {
  assert.match(settings, /pendingEmail/, 'SyncSettings harus membaca pendingEmail');
  assert.match(settings, /klik tautan konfirmasi|click the confirmation link/,
    'harus ada instruksi klik tautan di inbox');
  assert.match(settings, /Kirim ulang tautan konfirmasi|Resend confirmation link/,
    'harus ada tombol kirim ulang');
  assert.match(settings, /resendPendingEmail\s*\(/, 'tombol memanggil resendPendingEmail');
});
