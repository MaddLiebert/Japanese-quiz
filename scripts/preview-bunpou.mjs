// Verifikasi: tampilkan penjelasan pola dalam dua bahasa, persis seperti yang
// akan dirender BunpouTab. Dipakai untuk cek mata setelah menerjemahkan.
import { readFileSync } from 'node:fs';

const gn = JSON.parse(readFileSync('src/data/grammarNotes.json', 'utf8'));
const be = JSON.parse(readFileSync('src/data/bunpouExtra.json', 'utf8'));
const cur = JSON.parse(readFileSync('src/data/curriculum.json', 'utf8'));

function lookup(note) {
  if (!note) return null;
  const [kind, id] = note.split(':');
  const src = kind === 'x' ? be : gn;
  const e = src[id];
  if (!e?.desc) return null;
  return { id, pola: e.pola || '', pola_en: e.pola_en || '', desc: e.desc, desc_en: e.desc_en || '', ex: e.ex || [] };
}

const show = process.argv[2] ? [Number(process.argv[2])] : [1, 14, 20, 25];

for (const n of show) {
  const ch = cur.chapters[n - 1];
  console.log(`\n${'═'.repeat(70)}\nBAB ${n}\n${'═'.repeat(70)}`);
  const seen = new Set();
  for (const b of ch.bunpou) {
    if (!b.note || seen.has(b.note)) continue;
    seen.add(b.note);
    const t = lookup(b.note);
    if (!t) { console.log(`  [${b.note}] TIDAK ADA`); continue; }
    console.log(`\n  RUMUS  ID : ${t.pola}`);
    console.log(`  FORMULA EN: ${t.pola_en}`);
    console.log(`\n  ID: ${t.desc.slice(0, 120)}...`);
    console.log(`  EN: ${t.desc_en.slice(0, 120)}...`);
    console.log(`\n  contoh:`);
    t.ex.slice(0, 2).forEach((x) => {
      console.log(`    ${x.w}`);
      console.log(`      ID: ${x.m}`);
      console.log(`      EN: ${x.m_en}`);
    });
  }
}

// rekap
let noEn = 0, noPolaEn = 0, noMEn = 0, total = 0;
for (const src of [gn, be]) {
  for (const [k, e] of Object.entries(src)) {
    if (k.startsWith('_')) continue;
    total++;
    if (!e.desc_en) noEn++;
    if (!e.pola_en) noPolaEn++;
    for (const x of e.ex || []) if (!x.m_en) noMEn++;
  }
}
console.log(`\n${'─'.repeat(70)}`);
console.log(`REKAP: ${total} entri | tanpa desc_en: ${noEn} | tanpa pola_en: ${noPolaEn} | contoh tanpa m_en: ${noMEn}`);
