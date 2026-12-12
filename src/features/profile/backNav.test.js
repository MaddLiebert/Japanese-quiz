// backNav.test.js — tombol kembali /u/:id tidak boleh bikin riwayat loop.
//
// Regresi yang dijaga: dulu tombol 「← Papan Peringkat」 PUSH /leaderboard
// sehingga back browser memantul /leaderboard → /u/A → /leaderboard → ...
// Aturan: mundur (navigate(-1)) hanya bila ada riwayat SPA (history.state.idx > 0);
// kalau halaman dibuka dari tautan bersama, replace (bukan push) ke fallback.
import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldGoBack, goBackOr } from './backNav.js';

test('shouldGoBack: hanya true bila ada riwayat SPA (idx > 0)', () => {
  assert.equal(shouldGoBack({ idx: 2 }), true);
  assert.equal(shouldGoBack({ idx: 1 }), true);
  // Entri pertama SPA → tak ada yang bisa dimunduri.
  assert.equal(shouldGoBack({ idx: 0 }), false);
  assert.equal(shouldGoBack(null), false);
  assert.equal(shouldGoBack(undefined), false);
  assert.equal(shouldGoBack({}), false);
  assert.equal(shouldGoBack('nope'), false);
  assert.equal(shouldGoBack({ idx: '2' }), false); // string bukan angka
});

test('goBackOr: mundur bila ada riwayat, replace bila tidak (TIDAK pernah push)', () => {
  const calls = [];
  const navigate = (...args) => calls.push(args);

  // Kasus 1: datang dari leaderboard (idx > 0) → navigate(-1).
  globalThis.window = { history: { state: { idx: 3 } } };
  goBackOr(navigate);
  assert.deepEqual(calls.at(-1), [-1]);

  // Kasus 2: dibuka dari tautan bersama (idx 0) → replace, bukan push.
  globalThis.window = { history: { state: { idx: 0 } } };
  goBackOr(navigate, '/leaderboard');
  assert.deepEqual(calls.at(-1), ['/leaderboard', { replace: true }]);

  // Kasus 3: tanpa state sama sekali → tetap replace.
  globalThis.window = { history: { state: null } };
  goBackOr(navigate, '/leaderboard');
  assert.deepEqual(calls.at(-1), ['/leaderboard', { replace: true }]);

  // Tak ada pemanggilan yang PUSH /leaderboard tanpa replace.
  const pushed = calls.filter((c) => c[0] === '/leaderboard' && !(c[1] && c[1].replace));
  assert.equal(pushed.length, 0);

  delete globalThis.window;
});

// ── Lingkup SELURUH aplikasi ─────────────────────────────────────────────────
// Bug yang dilaporkan user: "tombol back nge-loop balik lagi". Ternyata bukan
// cuma di /u/:id — 29 tempat lain memakai `navigate(-1)` mentah, dan tombol
// "kembali" di halaman kurikulum memakai navigate('/learn') yang PUSH,
// sehingga riwayat jadi /learn → /kurikulum/1 → /learn → /kurikulum/1 → ...
// dan tombol back browser memantul di antara dua halaman itu.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) out.push(...walk(p));
    else if (/\.jsx?$/.test(name) && !/\.test\./.test(name)) out.push(p);
  }
  return out;
}

const SUMBER = [...walk(join(ROOT, 'src/pages')), ...walk(join(ROOT, 'src/features'))];

test('tidak ada navigate(-1) mentah di seluruh aplikasi', () => {
  const bad = [];
  for (const f of SUMBER) {
    // backNav.js justru TEMPAT-nya navigate(-1) dipakai — itu implementasinya
    if (f.endsWith('backNav.js')) continue;
    const src = readFileSync(f, 'utf8');
    const kode = src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ');
    if (kode.includes('navigate(-1)')) bad.push(f.slice(ROOT.length + 1).split('\\').join('/'));
  }
  assert.deepEqual(bad, [], 'wajib lewat goBackOr supaya ada fallback saat riwayat kosong');
});

test('ChapterReader memakai goBackOr untuk tombol kembali', () => {
  // ini akar loop yang dilaporkan: tombol "Kembali ke Kurikulum" mem-PUSH
  // /learn sehingga riwayat berisi /learn berganda
  const src = readFileSync(join(ROOT, 'src/features/kurikulum/ChapterReader.jsx'), 'utf8');
  assert.ok(/goBackOr\(navigate,\s*"\/learn"\)/.test(src),
    'tombol kembali harus goBackOr(navigate, "/learn")');

  // Halaman "bab tidak ditemukan" BOLEH navigate("/learn") langsung: di situ
  // tidak ada riwayat bermakna untuk dimunduri, jadi replace/push ke /learn
  // justru jalan keluar yang benar. Yang dilarang adalah tombol kembali di
  // halaman bab NORMAL memakai push.
  const tombolKembaliNormal = /←[\s\S]{0,200}?navigate\("\/learn"\)/;
  assert.ok(!tombolKembaliNormal.test(src),
    'tombol kembali di halaman bab tidak boleh push navigate("/learn")');
});

test('setiap file yang memakai goBackOr benar-benar mengimpornya', () => {
  const bad = [];
  for (const f of SUMBER) {
    const src = readFileSync(f, 'utf8');
    if (!src.includes('goBackOr(')) continue;
    if (!/import\s*\{[^}]*goBackOr[^}]*\}\s*from/.test(src)) {
      bad.push(f.slice(ROOT.length + 1).split('\\').join('/'));
    }
  }
  assert.deepEqual(bad, [], 'goBackOr dipakai tapi tidak diimpor → runtime error');
});

test('goBackOr memakai replace:true untuk fallback', () => {
  const src = readFileSync(join(ROOT, 'src/features/profile/backNav.js'), 'utf8');
  assert.ok(/replace:\s*true/.test(src), 'fallback harus replace:true supaya riwayat tidak menumpuk');
});
