// Cek furigana untuk kata yang dilaporkan salah oleh user.
//
// Catatan: annotate(text, dict) — argumen kedua adalah kamus langsung,
// BUKAN objek { dict }. Versi pertama script ini salah dan membuat semua
// hasil kosong (seolah furigana tidak muncul sama sekali).
import { readFileSync } from 'node:fs';
import { annotate } from '../src/features/kurikulum/furiganaText.js';

const dict = JSON.parse(readFileSync('src/data/readingDict.json', 'utf8'));
const cur = JSON.parse(readFileSync('src/data/curriculum.json', 'utf8'));

const render = (t) =>
  annotate(t, dict).map((x) => (x.r ? `${x.t}(${x.r})` : x.t)).join('');

const cases = ['〜人', 'あの人', '皆さん', '〜君', 'あの方', '人', '日本人', 'インドネシア人'];
for (const t of cases) console.log(`  ${t.padEnd(14)} → ${render(t)}`);

// semua kosakata berkanji: tampilkan yang furigananya berbeda dari kana aslinya
console.log('\nkosakata yang furigananya TIDAK cocok dengan bacaan di data:');
let mismatch = 0;
for (const ch of cur.chapters) {
  for (const w of ch.kotoba) {
    if (!w.k) continue;
    const out = annotate(w.k, dict);
    const gabung = out.map((x) => (x.r ? x.r : x.t)).join('');
    // gabung harus sama dengan w.w (bacaan resmi dari buku)
    if (gabung !== w.w) {
      mismatch++;
      if (mismatch <= 25) {
        console.log(`  bab${ch.chapter} ${w.k} → furigana "${gabung}" | seharusnya "${w.w}"`);
      }
    }
  }
}
console.log(`\ntotal tidak cocok: ${mismatch}`);
