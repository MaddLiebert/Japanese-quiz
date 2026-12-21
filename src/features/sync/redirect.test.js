// redirect.test.js — penjaga BUG 2 di SCOPE-sync-email.md.
//
// Bug yang dikunci: `redirectTo` dulu selalu `location.origin`. App yang dibuka
// dari localhost mengirim tautan reset/masuk ke localhost → tidak bisa diklik
// dari HP, dan user menyimpulkan fiturnya rusak.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveAuthRedirect, isLocalUrl } from './redirect.js';

test('VITE_SITE_URL menang atas origin sekarang', () => {
  const r = resolveAuthRedirect({
    siteUrl: 'https://nihongogakuen.my.id/',
    origin: 'http://localhost:5173',
  });
  assert.equal(r.url, 'https://nihongogakuen.my.id');
  assert.equal(r.source, 'env');
  assert.equal(r.local, false);
});

test('tanpa env → pakai origin sekarang, ditandai local kalau localhost', () => {
  const r = resolveAuthRedirect({ origin: 'http://localhost:5173' });
  assert.equal(r.url, 'http://localhost:5173');
  assert.equal(r.source, 'origin');
  assert.equal(r.local, true, 'UI perlu tahu untuk memperingatkan');
});

test('origin produksi tanpa env → tidak ditandai local', () => {
  const r = resolveAuthRedirect({ origin: 'https://japanese-quiz2222.vercel.app' });
  assert.equal(r.local, false);
  assert.equal(r.source, 'origin');
});

test('keduanya kosong → url undefined (Supabase pakai Site URL dashboard)', () => {
  assert.deepEqual(resolveAuthRedirect({}), { url: undefined, source: 'none', local: false });
  assert.deepEqual(resolveAuthRedirect(), { url: undefined, source: 'none', local: false });
});

test('isLocalUrl: localhost, loopback, LAN, mDNS — dan BUKAN domain publik', () => {
  for (const u of [
    'http://localhost:5173', 'http://127.0.0.1:5173', 'http://0.0.0.0',
    'http://192.168.1.10:5173', 'http://10.0.0.5', 'http://172.16.4.2',
    'http://macbook.local:5173', 'http://[::1]:5173',
  ]) {
    assert.equal(isLocalUrl(u), true, `harus local: ${u}`);
  }
  for (const u of [
    'https://nihongogakuen.my.id', 'https://japanese-quiz2222.vercel.app',
    'http://172.32.0.1', 'http://11.0.0.1', 'bukan url',
  ]) {
    assert.equal(isLocalUrl(u), false, `harus publik/bukan-local: ${u}`);
  }
});

test('slash di ujung dibuang supaya tidak jadi // di URL balik', () => {
  assert.equal(resolveAuthRedirect({ siteUrl: 'https://a.test///' }).url, 'https://a.test');
});
