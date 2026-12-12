// Cek apakah layer yang BERANIMASI mengandung feTurbulence di dalamnya.
//
// Ini inti masalahnya: feTurbulence di dalam `backgroundImage` dihitung SEKALI
// saat raster. Tapi kalau elemennya berada di dalam lapisan yang di-scale atau
// di-translate terus-menerus (Ken Burns / napas tinta), browser harus
// me-raster ulang permukaan seluas layar tiap frame — dan fractal noise
// 4 octaves itu mahal.
import { readFileSync } from 'node:fs';

const FILES = [
  ['heian', 'src/features/cinematic/heian/components/WashiBackdrop.jsx'],
  ['edo', 'src/features/cinematic/edo/components/EdoBackdrop.jsx'],
  ['meiji', 'src/features/cinematic/meiji/components/MeijiBackdrop.jsx'],
  ['showa', 'src/features/cinematic/showa/components/ShowaBackdrop.jsx'],
  ['anime', 'src/features/cinematic/anime/components/AnimeBackdrop.jsx'],
  ['cyberpunk', 'src/features/cinematic/cyberpunk/components/CyberBackdrop.jsx'],
];

for (const [tema, f] of FILES) {
  let src;
  try { src = readFileSync(f, 'utf8'); } catch { continue; }

  // cari blok yang punya feTurbulence
  const lines = src.split('\n');
  const turbLines = lines
    .map((l, i) => ({ l, i: i + 1 }))
    .filter((x) => x.l.includes('feTurbulence'));

  // cari blok motion.div (yang beranimasi)
  const motionBlocks = src.split('<motion.').length - 1;
  const willChange = (src.match(/willChange/g) || []).length;

  console.log(`\n=== ${tema} ===`);
  console.log(`  feTurbulence : ${turbLines.length} (baris ${turbLines.map((x) => x.i).join(', ')})`);
  console.log(`  motion layer : ${motionBlocks}`);
  console.log(`  willChange   : ${willChange}`);

  // apakah elemen turbulence berada di dalam motion layer?
  for (const t of turbLines) {
    // cari <motion. terdekat SEBELUM baris ini
    let dalamMotion = false;
    for (let k = t.i - 1; k >= 0; k--) {
      if (lines[k].includes('<motion.')) { dalamMotion = true; break; }
      if (lines[k].includes('</div>') && k < t.i - 20) break;
    }
    console.log(`  baris ${t.i}: di dalam motion layer? ${dalamMotion ? 'YA (raster ulang tiap frame)' : 'tidak (statis, aman)'}`);
  }
}
