import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

// Guard performa tema cinematic.
//
// GEJALA YANG DILAPORKAN USER: "ada tema yang berat banget, lag patah-patah".
//
// PENYEBAB YANG DITEMUKAN:
// Semua tema (kecuali cyberpunk) memakai `feTurbulence` di dalam
// `backgroundImage`. Itu SVG FILTER — hasilnya dihitung saat raster. Karena
// lapisan backdrop ikut di-scale oleh Ken Burns (SceneLayer), browser harus
// me-raster ulang permukaan seluas layar TIAP FRAME. Fractal noise 2–4 octaves
// itu mahal. Cyberpunk — satu-satunya yang mulus — justru satu-satunya yang
// tidak memakai turbulence.
//
// Perbaikan: ganti dengan PNG tile statis (public/textures/*.png), yang praktis
// gratis karena browser cuma menyalin piksel.
//
// Test ini mengunci supaya turbulence tidak kembali masuk ke kode.

const ROOT = process.cwd();
const TEMAS = ['heian', 'edo', 'meiji', 'showa', 'anime', 'cyberpunk'];

const backdropPath = (t) => {
  const nama = { heian: 'Washi', edo: 'Edo', meiji: 'Meiji', showa: 'Showa', anime: 'Anime', cyberpunk: 'Cyber' }[t];
  return join(ROOT, `src/features/cinematic/${t}/components/${nama}Backdrop.jsx`);
};

// buang komentar — banyak komentar MENJELASKAN kenapa turbulence dihapus
function stripComments(src) {
  return src
    .replace(/\{?\/\*[\s\S]*?\*\/\}?/g, ' ')
    .replace(/^\s*\/\/.*$/gm, ' ');
}

test('tidak ada feTurbulence aktif di backdrop mana pun', () => {
  const bad = [];
  for (const t of TEMAS) {
    const p = backdropPath(t);
    if (!existsSync(p)) continue;
    const src = stripComments(readFileSync(p, 'utf8'));
    if (src.includes('feTurbulence')) bad.push(`${t}: masih memakai feTurbulence`);
  }
  assert.deepEqual(bad, [], 'feTurbulence memicu raster ulang tiap frame → patah-patah');
});

test('semua tema memakai tekstur PNG statis, bukan SVG filter', () => {
  const bad = [];
  for (const t of TEMAS) {
    if (t === 'cyberpunk') continue; // cyberpunk tidak butuh grain kertas
    const p = backdropPath(t);
    if (!existsSync(p)) continue;
    const src = readFileSync(p, 'utf8');
    if (!src.includes('noiseTextures')) bad.push(`${t}: belum mengimpor noiseTextures`);
  }
  assert.deepEqual(bad, []);
});

test('file tekstur PNG ada dan valid', () => {
  for (const nama of ['noise-fine', 'noise-mid', 'noise-coarse']) {
    const p = join(ROOT, `public/textures/${nama}.png`);
    assert.ok(existsSync(p), `${nama}.png tidak ada — jalankan scripts/make-noise-textures.mjs`);
    const buf = readFileSync(p);
    // signature PNG
    assert.equal(buf.slice(0, 8).toString('hex'), '89504e470d0a1a0a', `${nama}.png bukan PNG valid`);
    // ukuran wajar: kalau terlalu besar, bundle ikut membengkak
    assert.ok(buf.length < 100 * 1024, `${nama}.png terlalu besar (${(buf.length / 1024).toFixed(1)} KB)`);
  }
});

test('backgroundImage NOISE selalu disertai backgroundSize', () => {
  // tanpa backgroundSize, PNG akan direntang menutupi layar — polanya jadi
  // kabur/pecah, dan biayanya naik lagi karena area raster membesar
  const bad = [];
  for (const t of TEMAS) {
    const p = backdropPath(t);
    if (!existsSync(p)) continue;
    const src = readFileSync(p, 'utf8');
    if (!src.includes('NOISE_')) continue;
    if (!src.includes('backgroundSize') && !src.includes('NOISE_SIZE')) {
      bad.push(`${t}: ada NOISE_ tanpa backgroundSize`);
    }
  }
  assert.deepEqual(bad, []);
});

test('lapisan backdrop yang beranimasi punya willChange', () => {
  // willChange memindahkan elemen ke lapisan compositor sendiri, supaya
  // animasi transform tidak memicu paint ulang seluruh halaman
  const bad = [];
  for (const t of TEMAS) {
    const p = backdropPath(t);
    if (!existsSync(p)) continue;
    const src = readFileSync(p, 'utf8');
    const adaMotion = /<motion\./.test(src);
    if (adaMotion && !src.includes('willChange')) {
      bad.push(`${t}: punya motion layer tanpa willChange`);
    }
  }
  assert.deepEqual(bad, []);
});

test('tidak ada animasi properti layout (width/height/top/left)', () => {
  // animasi width/height/top/left memicu reflow tiap frame. Yang murah hanya
  // transform (x/y/scale/rotate) dan opacity.
  const bad = [];
  for (const t of TEMAS) {
    const p = backdropPath(t);
    if (!existsSync(p)) continue;
    const src = stripComments(readFileSync(p, 'utf8'));
    // cari animate/initial yang mengubah properti layout
    const m = src.match(/\b(animate|initial|exit)=\{\{[^}]*\b(width|height|top|left|right|bottom|margin)\s*:/g);
    if (m) bad.push(`${t}: ${m.length} animasi properti layout`);
  }
  assert.deepEqual(bad, []);
});
