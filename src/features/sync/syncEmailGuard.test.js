// syncEmailGuard.test.js — penjaga 5 bug di docs/SCOPE-sync-email.md.
//
// Pola sama seperti syncAnonGuard.test.js: baca sumber sebagai TEKS (repo ini
// tidak memakai testing-library). Yang dikunci di sini adalah HAL YANG BIKIN
// BUG ITU KEMBALI, bukan detail implementasi:
//
//   BUG 1  reset password buntu  → event PASSWORD_RECOVERY harus ditangani, dan
//                                  form sandi baru harus terpasang di app.
//   BUG 2  tautan ke localhost   → jangan ada lagi `redirectTo: location.origin`.
//   BUG 3  kuota email tak terlihat → AuthModal memakai emailCooldown.
//   BUG 4  tak ada ganti email   → SyncSettings punya jalur changeEmail.
//   BUG 5  verifikasi tak tampil → SyncSettings membaca email_confirmed_at.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(join(here, f), 'utf8');
// Buang komentar supaya kalimat di komentar sendiri tidak ikut "lolos" cek.
const strip = (src) => src
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/(^|[^:])\/\/.*$/gm, '$1');

const ctx = strip(read('SyncContext.jsx'));
const modal = strip(read('PasswordRecoveryModal.jsx'));
const auth = strip(read('AuthModal.jsx'));
const settings = strip(read('SyncSettings.jsx'));
const app = strip(readFileSync(join(here, '..', '..', 'App.jsx'), 'utf8'));

test('BUG 1: PASSWORD_RECOVERY ditangani, bukan dianggap login biasa', () => {
  assert.match(ctx, /evt\s*===\s*['"]PASSWORD_RECOVERY['"]/,
    'onAuthStateChange harus menangani PASSWORD_RECOVERY');
  assert.match(ctx, /markRecovery\s*\(/, 'event recovery harus menandai sesi');
  // Harus ada jalan keluar: updateUser({ password })
  assert.match(ctx, /updateUser\s*\(\s*\{\s*password/, 'perlu updateUser({ password })');
});

test('BUG 1: form sandi baru terpasang di App dan memakai updatePassword', () => {
  assert.match(app, /PasswordRecoveryModal/, 'modal harus dirender di App');
  assert.match(modal, /updatePassword\s*\(/, 'modal harus memanggil updatePassword');
  // Modal hanya boleh tampil saat alur reset (recovery) ATAU layar konfirmasi
  // setelah sandi tersimpan (justSaved). Di luar itu harus return null.
  assert.match(modal, /const\s+open\s*=\s*recovery\s*\|\|\s*justSaved/,
    'modal harus digerbang oleh recovery / justSaved');
  assert.match(modal, /if\s*\(!open\)\s*return\s+null/, 'modal hanya muncul saat recovery');
});

test('BUG 1: bootstrap menahan pull/reload saat balik dari tautan auth', () => {
  assert.match(ctx, /isAuthCallbackUrl\s*\(/, 'harus memakai isAuthCallbackUrl');
  assert.match(ctx, /if\s*\(returningFromLink\)\s*return/, 'pull dilewati saat callback');
});

test('BUG 2: tidak ada lagi redirectTo dari location.origin mentah', () => {
  const hits = ctx.match(/redirectTo\s*:\s*location\.origin/g) || [];
  assert.equal(hits.length, 0, `masih ada ${hits.length} redirectTo: location.origin`);
  assert.match(ctx, /resolveAuthRedirect\s*\(/, 'harus memakai resolveAuthRedirect');
  assert.match(ctx, /VITE_SITE_URL/, 'alamat produksi diambil dari VITE_SITE_URL');
});

test('BUG 3: AuthModal menampilkan sisa kuota email sebelum kirim', () => {
  assert.match(auth, /emailQuota\s*\(/, 'AuthModal harus membaca kuota email');
  assert.match(auth, /markEmailSent\s*\(/, 'kirim sukses harus dicatat');
  assert.match(auth, /mail\.remaining/, 'UI harus menampilkan sisa kuota');
});

test('BUG 4: ada jalur ganti email yang bisa dipakai user', () => {
  assert.match(ctx, /changeEmail/, 'SyncContext harus menyediakan changeEmail');
  assert.match(settings, /changeEmail\s*\(/, 'Settings harus memanggil changeEmail');
});

test('BUG 5: status verifikasi email ditampilkan', () => {
  assert.match(settings, /email_confirmed_at/, 'Settings harus membaca email_confirmed_at');
  assert.match(ctx, /resendVerification/, 'harus ada cara kirim ulang verifikasi');
});

test('semua aksi baru diekspos lewat context value', () => {
  for (const k of ['recovery', 'updatePassword', 'cancelRecovery', 'changeEmail', 'resendVerification']) {
    assert.match(ctx, new RegExp(`\\b${k}\\b`), `context value harus mengekspos ${k}`);
  }
});
