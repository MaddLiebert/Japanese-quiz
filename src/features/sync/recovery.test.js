// recovery.test.js — penjaga alur "lupa sandi" (BUG 1 di SCOPE-sync-email.md).
//
// Bug yang dikunci: tautan reset membuat sesi SAH, tapi app tidak punya tempat
// memasukkan sandi baru → user terkunci. Penanda recovery + validasi sandi di
// sini yang membuat form itu wajib muncul.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  RECOVERY_KEY, RECOVERY_TTL_MS, MIN_PASSWORD,
  validateNewPassword, markRecovery, clearRecovery, isRecoveryPending, isAuthCallbackUrl,
  authCallbackError,
} from './recovery.js';

// localStorage tiruan minimal (tanpa browser).
const fakeStorage = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    _map: m,
  };
};

test('validateNewPassword: kosong / terlalu pendek / tidak cocok ditolak', () => {
  assert.deepEqual(validateNewPassword(''), { ok: false, code: 'empty' });
  assert.deepEqual(validateNewPassword('  '), { ok: false, code: 'short' });
  assert.deepEqual(validateNewPassword('12345'), { ok: false, code: 'short' });
  assert.deepEqual(validateNewPassword('123456', '123457'), { ok: false, code: 'mismatch' });
  assert.equal(MIN_PASSWORD, 6);
});

test('validateNewPassword: 6 karakter & cocok diterima (tanpa confirm juga)', () => {
  assert.deepEqual(validateNewPassword('123456'), { ok: true });
  assert.deepEqual(validateNewPassword('rahasia', 'rahasia'), { ok: true });
});

test('markRecovery → isRecoveryPending true untuk user yang sama', () => {
  const s = fakeStorage();
  const now = 1_800_000_000_000;
  markRecovery(s, 'uid-1', now);
  assert.equal(isRecoveryPending(s, 'uid-1', now), true);
  // user lain TIDAK kena (penanda milik sesi lain)
  assert.equal(isRecoveryPending(s, 'uid-2', now), false);
});

test('isRecoveryPending: sesi belum terbaca (userId null) tetap dianggap pending', () => {
  const s = fakeStorage();
  const now = 1_800_000_000_000;
  markRecovery(s, 'uid-1', now);
  assert.equal(isRecoveryPending(s, null, now), true);
});

test('isRecoveryPending: kadaluarsa setelah TTL → tidak mengunci selamanya', () => {
  const s = fakeStorage();
  const now = 1_800_000_000_000;
  markRecovery(s, 'uid-1', now);
  assert.equal(isRecoveryPending(s, 'uid-1', now + RECOVERY_TTL_MS + 1), false);
});

test('isRecoveryPending: penanda rusak / tanpa waktu tidak mengunci', () => {
  const s = fakeStorage();
  s.setItem(RECOVERY_KEY, '{bukan json');
  assert.equal(isRecoveryPending(s, 'uid-1', Date.now()), false);
  s.setItem(RECOVERY_KEY, JSON.stringify({ uid: 'uid-1' }));
  assert.equal(isRecoveryPending(s, 'uid-1', Date.now()), false);
});

test('clearRecovery: setelah sukses ganti sandi, alur selesai', () => {
  const s = fakeStorage();
  markRecovery(s, 'uid-1', Date.now());
  clearRecovery(s);
  assert.equal(isRecoveryPending(s, 'uid-1', Date.now()), false);
  assert.equal(s.getItem(RECOVERY_KEY), null);
});

test('storage null (SSR/test) tidak melempar', () => {
  assert.doesNotThrow(() => markRecovery(null, 'u'));
  assert.doesNotThrow(() => clearRecovery(null));
  assert.equal(isRecoveryPending(null, 'u'), false);
});

test('isAuthCallbackUrl: deteksi ?code= (PKCE) dan #access_token= (implicit)', () => {
  assert.equal(isAuthCallbackUrl('https://app.test/?code=abc123'), true);
  assert.equal(isAuthCallbackUrl('https://app.test/#access_token=x&refresh_token=y'), true);
  assert.equal(isAuthCallbackUrl('https://app.test/#error=access_denied'), true);
  // URL biasa → bukan callback (jangan menahan pull selamanya)
  assert.equal(isAuthCallbackUrl('https://app.test/'), false);
  assert.equal(isAuthCallbackUrl('https://app.test/settings?tab=1'), false);
  assert.equal(isAuthCallbackUrl('bukan url'), false);
});

test('authCallbackError: tautan kadaluarsa / sudah dipakai → pesan yang bisa ditindaklanjuti', () => {
  const expired = authCallbackError(
    'https://app.test/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired',
  );
  assert.match(expired, /kadaluarsa|pernah dipakai/i);
  // PKCE: error datang di query string
  assert.ok(authCallbackError('https://app.test/?error=access_denied&error_code=otp_expired'));
});

test('authCallbackError: tanpa error di URL → null (jangan ganggu user)', () => {
  assert.equal(authCallbackError('https://app.test/?code=abc'), null);
  assert.equal(authCallbackError('https://app.test/'), null);
  assert.equal(authCallbackError('bukan url'), null);
});

test('authCallbackError: error lain diteruskan apa adanya, + jadi spasi', () => {
  const m = authCallbackError('https://app.test/#error=server_error&error_description=Something+went+wrong');
  assert.equal(m, 'Something went wrong');
});
