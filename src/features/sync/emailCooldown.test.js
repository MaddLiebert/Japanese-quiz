// emailCooldown.test.js — penjaga BUG 3 di SCOPE-sync-email.md.
//
// Bug yang dikunci: batas email tier gratis (~2–4/jam) baru terlihat SETELAH
// user kena 429. Hitungan lokal di sini membuat UI bisa menampilkan sisa kuota
// dan sisa detik jeda sebelum tombol kirim ditekan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EMAIL_COOLDOWN_MS, EMAIL_HOURLY_LIMIT,
  markEmailSent, emailQuota, retrySeconds, resetEmailLog,
} from './emailCooldown.js';

const fakeStorage = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
  };
};

const T0 = 1_800_000_000_000;

test('storage kosong → boleh kirim, sisa penuh', () => {
  const q = emailQuota(fakeStorage(), T0);
  assert.equal(q.sent, 0);
  assert.equal(q.remaining, EMAIL_HOURLY_LIMIT);
  assert.equal(q.blocked, false);
  assert.equal(q.retryInMs, 0);
});

test('baru kirim → terkunci selama cooldown, lalu boleh lagi', () => {
  const s = fakeStorage();
  markEmailSent(s, T0);
  const q1 = emailQuota(s, T0 + 1000);
  assert.equal(q1.blocked, true);
  assert.equal(q1.retryInMs, EMAIL_COOLDOWN_MS - 1000);
  assert.equal(retrySeconds(s, T0 + 1000), Math.ceil((EMAIL_COOLDOWN_MS - 1000) / 1000));
  // lewat cooldown → boleh
  assert.equal(emailQuota(s, T0 + EMAIL_COOLDOWN_MS + 1).blocked, false);
});

test('kuota per jam habis → blocked walau cooldown sudah lewat', () => {
  const s = fakeStorage();
  for (let i = 0; i < EMAIL_HOURLY_LIMIT; i++) markEmailSent(s, T0 + i * EMAIL_COOLDOWN_MS);
  const now = T0 + (EMAIL_HOURLY_LIMIT - 1) * EMAIL_COOLDOWN_MS + EMAIL_COOLDOWN_MS + 1;
  const q = emailQuota(s, now);
  assert.equal(q.remaining, 0);
  assert.equal(q.blocked, true, 'kuota habis = tombol kirim harus mati');
});

test('hitungan lama (>1 jam) dibuang → kuota pulih', () => {
  const s = fakeStorage();
  for (let i = 0; i < EMAIL_HOURLY_LIMIT; i++) markEmailSent(s, T0);
  assert.equal(emailQuota(s, T0 + 60 * 60 * 1000 + 1).remaining, EMAIL_HOURLY_LIMIT);
});

test('storage null fail-open (app tetap jalan, tanpa rem)', () => {
  assert.doesNotThrow(() => markEmailSent(null, T0));
  const q = emailQuota(null, T0);
  assert.equal(q.blocked, false);
});

test('resetEmailLog mengosongkan hitungan', () => {
  const s = fakeStorage();
  markEmailSent(s, T0);
  resetEmailLog(s);
  assert.equal(emailQuota(s, T0 + 1000).sent, 0);
});

test('entri rusak di storage tidak bikin crash', () => {
  const s = fakeStorage();
  s.setItem('sync_email_log_v1', '{rusak');
  assert.doesNotThrow(() => emailQuota(s, T0));
  assert.equal(emailQuota(s, T0).sent, 0);
});
