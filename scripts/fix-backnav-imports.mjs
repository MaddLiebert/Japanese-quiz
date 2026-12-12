// Perbaiki path import goBackOr yang salah setelah penggantian massal.
//
// Kenapa perlu script terpisah: pengganti otomatis sebelumnya menghitung
// kedalaman relatif dengan keliru, jadi src/pages/*.jsx dapat
// "./profile/backNav" padahal seharusnya "../features/profile/backNav".
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, basename, join } from 'node:path';

const FILES = [
  'src/features/leaderboard/Leaderboard.jsx',
  'src/features/quiz/MondaiChapterFlow.jsx',
  'src/features/social/Friends.jsx',
  ...[
    'AnimeCheckpoint', 'AnimeClaw', 'AnimeHistory', 'AnimePractice', 'AnimeShop', 'Codex',
    'CyberpunkHistory', 'EdoHistory', 'HakoneCheckpoint', 'HeianHistory', 'KokkaiCheckpoint',
    'Learn', 'MeijiHistory', 'Neologism', 'OwariCheckpoint', 'Practice', 'Review', 'Settings',
    'ShowaHistory', 'SotsugyoCheckpoint', 'Speaking', 'Typing', 'Writing',
  ].map((n) => `src/pages/${n}.jsx`),
];

const TARGET = 'src/features/profile/backNav';

function relativeTo(file) {
  const dari = dirname(file).split('/');
  const ke = TARGET.split('/');
  let i = 0;
  while (i < dari.length && i < ke.length && dari[i] === ke[i]) i++;
  const naik = dari.length - i;
  const sisa = ke.slice(i).join('/');
  return (naik ? '../'.repeat(naik) : './') + sisa;
}

let n = 0;
for (const f of FILES) {
  let src;
  try { src = readFileSync(f, 'utf8'); } catch { console.log(`  lewat (tidak ada): ${f}`); continue; }
  const benar = relativeTo(f);
  const baru = src.replace(/import \{ goBackOr \} from "[^"]+";/, `import { goBackOr } from "${benar}";`);
  if (baru !== src) {
    writeFileSync(f, baru);
    console.log(`  ${basename(f).padEnd(26)} → ${benar}`);
    n++;
  }
}
console.log(`\ndiperbaiki: ${n}`);
