// Uji penyelarasan kanji↔kana untuk halaman 語彙.
//
// Standar yang dipakai: hasil gabungan HARUS sama persis dengan bacaan resmi
// dari buku (field `w`). Kalau tidak sama, jangan tampilkan furigana — lebih
// baik kosong daripada salah baca.
import { readFileSync } from 'node:fs';
import { alignReading, joinReading } from '../src/features/kurikulum/kotobaFurigana.js';

const cur = JSON.parse(readFileSync('src/data/curriculum.json', 'utf8'));

let bisa = 0;
let tidak = 0;
let salah = 0;
const gagal = [];

for (const ch of cur.chapters) {
  for (const w of ch.kotoba) {
    if (!w.k) continue; // kana saja, tidak perlu furigana
    const parts = alignReading(w.k, w.w);
    if (!parts) {
      tidak++;
      gagal.push(`bab${ch.chapter} ${w.k} (${w.w})`);
      continue;
    }
    const gabung = joinReading(parts);
    if (gabung !== w.w) {
      salah++;
      gagal.push(`bab${ch.chapter} ${w.k} → "${gabung}" ≠ "${w.w}"`);
    } else {
      bisa++;
    }
  }
}

console.log(`kosakata berkanji : ${bisa + tidak + salah}`);
console.log(`  furigana benar  : ${bisa}`);
console.log(`  tanpa furigana  : ${tidak}  (tidak bisa diselaraskan — aman, kosong)`);
console.log(`  SALAH BACA      : ${salah}  (harus 0)`);

if (salah) {
  console.log('\n✗ salah baca:');
  gagal.filter((g) => g.includes('≠')).slice(0, 20).forEach((g) => console.log('  ' + g));
}
if (tidak) {
  console.log('\ncontoh yang tanpa furigana (wajar, mis. beda kata):');
  gagal.filter((g) => !g.includes('≠')).slice(0, 12).forEach((g) => console.log('  ' + g));
}

// tampilkan beberapa contoh yang BERHASIL
console.log('\ncontoh hasil:');
const contoh = ['〜人', '〜君', '〜円', '〜分', '〜時', 'あの人', '皆さん', '日本人'];
for (const ch of cur.chapters) {
  for (const w of ch.kotoba) {
    if (!w.k || !contoh.includes(w.k)) continue;
    const parts = alignReading(w.k, w.w);
    const render = parts
      ? parts.map((p) => (p.r ? `${p.t}(${p.r})` : p.t)).join('')
      : `${w.k}  (tanpa furigana)`;
    console.log(`  ${w.k.padEnd(10)} → ${render}`);
  }
}
