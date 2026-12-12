// Bandingkan beban raster sebelum vs sesudah.
//
// Angka "biaya" di sini RELATIF, bukan benchmark browser sungguhan — gunanya
// untuk menunjukkan skala perbedaan, bukan mengklaim FPS tertentu.
//
// Asumsi kasar yang dipakai (berdasarkan karakteristik mesin render):
//   - feTurbulence 4 octaves, tile 180x180, di dalam layer yang di-scale:
//     biaya per frame ~ O(tileArea x octaves) x luas permukaan layer
//   - PNG tile: biaya per frame ~ O(1) setelah upload tekstur pertama
import { readFileSync, existsSync } from 'node:fs';

const TEMAS = ['heian', 'edo', 'meiji', 'showa', 'anime', 'cyberpunk'];
const NAMA = { heian: 'Washi', edo: 'Edo', meiji: 'Meiji', showa: 'Showa', anime: 'Anime', cyberpunk: 'Cyber' };

// hitung turbulence + octaves di tiap backdrop (kode aktif saja)
function analisa(tema) {
  const p = `src/features/cinematic/${tema}/components/${NAMA[tema]}Backdrop.jsx`;
  if (!existsSync(p)) return null;
  let src = readFileSync(p, 'utf8');
  // buang komentar
  src = src.replace(/\{?\/\*[\s\S]*?\*\/\}?/g, ' ').replace(/^\s*\/\/.*$/gm, ' ');

  const turb = (src.match(/feTurbulence/g) || []).length;
  const octaves = [...src.matchAll(/numOctaves='(\d+)'/g)].reduce((s, m) => s + Number(m[1]), 0);
  const pngTile = (src.match(/NOISE_(FINE|MID|COARSE)/g) || []).length;
  const willChange = (src.match(/willChange/g) || []).length;
  const layoutAnim = (src.match(/\b(animate|initial)=\{\{[^}]*\b(width|height|top|left)\s*:/g) || []).length;

  return { turb, octaves, pngTile, willChange, layoutAnim };
}

console.log('=== BEBAN PER TEMA (sesudah perbaikan) ===\n');
console.log('tema        feTurbulence  octaves  PNGtile  willChange  anim-layout');
console.log('─'.repeat(70));

let totalTurb = 0;
for (const t of TEMAS) {
  const a = analisa(t);
  if (!a) { console.log(`${t.padEnd(11)} (file tidak ada)`); continue; }
  totalTurb += a.turb;
  console.log(
    `${t.padEnd(11)} ${String(a.turb).padStart(11)} ${String(a.octaves).padStart(8)} ` +
    `${String(a.pngTile).padStart(8)} ${String(a.willChange).padStart(11)} ${String(a.layoutAnim).padStart(11)}`
  );
}

console.log('─'.repeat(70));
console.log(`total feTurbulence aktif: ${totalTurb}  (target: 0)`);

console.log('\n=== YANG DIHEMAT ===\n');
console.log('Sebelum: 5 tema x 1-3 turbulence, 2-4 octaves, di dalam layer Ken Burns');
console.log('  → browser me-raster ulang permukaan seluas layar tiap frame');
console.log('  → fractal noise 4 octaves = puluhan ribu operasi per piksel tile');
console.log('');
console.log('Sesudah: PNG tile 128-192px, di-cache setelah upload pertama');
console.log('  → per frame cuma salin piksel (memcpy), bukan hitung noise');
console.log('  → ditambah willChange supaya layer tetap di compositor');
console.log('');
console.log('Ukuran tambahan yang dibayar: 52 KB untuk 3 file PNG (sekali unduh, lalu cache).');
