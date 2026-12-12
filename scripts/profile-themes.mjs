// Pindai pola yang diketahui bikin lag di tema cinematic.
//
// Kenapa statis: browser tool mati di sesi ini, jadi FPS tidak bisa diukur.
// Tapi penyebab "patah-patah" di React + CSS biasanya cuma beberapa pola:
//
//   1. requestAnimationFrame + setState  -> re-render React 60x/detik
//   2. animasi properti non-compositor   -> layout/paint tiap frame
//      (width, height, top, left, margin, background-position pada layer besar)
//   3. feTurbulence / SVG filter         -> raster ulang, sangat mahal
//   4. backdrop-filter / blur besar      -> baca ulang seluruh layer di belakang
//   5. box-shadow besar dianimasikan     -> paint ulang area luas
//   6. banyak layer gradien ditumpuk     -> overdraw
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = 'src/features/cinematic';

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) out.push(...walk(p));
    else if (/\.(jsx?|css)$/.test(name)) out.push(p);
  }
  return out;
}

const files = walk(ROOT);
const TEMAS = ['heian', 'edo', 'meiji', 'showa', 'anime', 'cyberpunk'];

const RULES = [
  { id: 'raf-setstate', re: /requestAnimationFrame[\s\S]{0,400}?set[A-Z]\w*\(/g, berat: 3, ket: 'rAF + setState → re-render React tiap frame' },
  { id: 'feturbulence', re: /feTurbulence/g, berat: 2, ket: 'SVG feTurbulence → raster ulang, sangat mahal' },
  { id: 'backdrop-filter', re: /backdrop-filter\s*:/g, berat: 3, ket: 'backdrop-filter → baca ulang layer di belakang' },
  { id: 'blur-animated', re: /filter:\s*['"`]?blur\([^)]*\)['"`]?\s*[,}]/g, berat: 2, ket: 'blur() di style/animate → paint mahal tiap frame' },
  { id: 'animasi-layout', re: /animation:[^;\n]*(width|height|top|left|right|bottom|margin)/g, berat: 3, ket: 'animasi properti layout → reflow tiap frame' },
  { id: 'shadow-besar', re: /box-shadow:[^;\n]*\d{2,}px/g, berat: 1, ket: 'box-shadow radius besar → paint luas' },
  { id: 'will-change', re: /will-change\s*:/g, berat: -1, ket: 'will-change ada (bagus, bantu compositor)' },
  { id: 'transform-anim', re: /animation:[^;\n]*(translate|scale|rotate|opacity)/g, berat: -1, ket: 'animasi transform/opacity (murah, compositor)' },
];

// Buang komentar dulu — banyak komentar di repo ini yang MENJELASKAN pola mahal
// ("tanpa feTurbulence karena ..."), dan itu bukan kode yang jalan.
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, ' ')      // /* ... */ dan {/* ... */}
    .replace(/^\s*\/\/.*$/gm, ' ')          // // di awal baris
    .replace(/([^:])\/\/.*$/gm, '$1');      // // di akhir baris (jaga http://)
}

const hasil = {};
for (const t of TEMAS) hasil[t] = { skor: 0, temuan: {} };

for (const f of files) {
  const norm = f.split('\\').join('/');
  const tema = TEMAS.find((t) => norm.includes(`/${t}/`));
  if (!tema) continue;
  const src = stripComments(readFileSync(f, 'utf8'));
  for (const r of RULES) {
    const m = src.match(r.re);
    if (!m) continue;
    const n = m.length;
    hasil[tema].skor += r.berat * n;
    if (!hasil[tema].temuan[r.id]) hasil[tema].temuan[r.id] = { n: 0, files: [] };
    hasil[tema].temuan[r.id].n += n;
    if (hasil[tema].temuan[r.id].files.length < 4) {
      hasil[tema].temuan[r.id].files.push(relative('.', f));
    }
  }
}

const urut = Object.entries(hasil).sort((a, b) => b[1].skor - a[1].skor);
console.log('=== SKOR BEBAN PER TEMA (makin tinggi makin berat) ===\n');
for (const [t, h] of urut) {
  console.log(`${t.padEnd(11)} skor ${String(h.skor).padStart(4)}`);
}
console.log('\n=== RINCIAN TEMA TERBERAT ===\n');
const [terberat, data] = urut[0];
console.log(`tema: ${terberat}\n`);
for (const [id, v] of Object.entries(data.temuan).sort((a, b) => b[1].n - a[1].n)) {
  const rule = RULES.find((r) => r.id === id);
  console.log(`  ${String(v.n).padStart(3)}x ${id.padEnd(16)} ${rule.ket}`);
  v.files.forEach((f) => console.log(`        ${f}`));
}
