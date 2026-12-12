// Gabungkan terjemahan Inggris ke grammarNotes.json & bunpouExtra.json.
//
// ⚠️ GUARD KETAT: setiap entri WAJIB punya desc_en, dan jumlah ex_en harus
// SAMA PERSIS dengan jumlah ex. Kalau tidak sejajar, arti Inggris akan
// menempel ke contoh yang salah — pemain belajar terjemahan keliru tanpa
// ada yang sadar. Script ini menolak menulis kalau ada yang tidak cocok.
import { readFileSync, writeFileSync } from 'node:fs';

const BATCHES = ['.hermes/en-batch-1.json', '.hermes/en-batch-2.json', '.hermes/en-batch-3.json'];

const en = {};
for (const f of BATCHES) {
  const part = JSON.parse(readFileSync(f, 'utf8'));
  for (const [k, v] of Object.entries(part)) {
    if (en[k]) throw new Error(`duplikat kunci: ${k} (di ${f})`);
    en[k] = v;
  }
}
console.log(`entri terjemahan terkumpul: ${Object.keys(en).length}`);

const grammarNotes = JSON.parse(readFileSync('src/data/grammarNotes.json', 'utf8'));
const bunpouExtra = JSON.parse(readFileSync('src/data/bunpouExtra.json', 'utf8'));

const errors = [];
let touchedG = 0;
let touchedX = 0;

function apply(target, prefix) {
  let count = 0;
  for (const [id, entry] of Object.entries(target)) {
    if (id.startsWith('_')) continue;
    const tr = en[id];
    if (!tr) {
      errors.push(`${prefix}${id}: TIDAK ADA terjemahan`);
      continue;
    }
    if (!tr.desc_en || !tr.desc_en.trim()) {
      errors.push(`${prefix}${id}: desc_en kosong`);
      continue;
    }
    const exCount = (entry.ex || []).length;
    const enCount = (tr.ex_en || []).length;
    if (exCount !== enCount) {
      errors.push(`${prefix}${id}: contoh ${exCount} vs terjemahan ${enCount}`);
      continue;
    }
    // pastikan tidak ada sisa kata Indonesia di desc_en
    const ID_WORDS = /\b(dan|yang|dengan|untuk|adalah|tidak|dipakai|berarti|kalimat|kata|benda|kerja|sifat)\b/i;
    if (ID_WORDS.test(tr.desc_en)) {
      errors.push(`${prefix}${id}: desc_en masih ada kata Indonesia`);
      continue;
    }

    entry.desc_en = tr.desc_en.trim();
    (entry.ex || []).forEach((x, i) => {
      x.m_en = tr.ex_en[i].trim();
    });
    count++;
  }
  return count;
}

touchedG = apply(grammarNotes, '');
touchedX = apply(bunpouExtra, '');

// kunci terjemahan yang tidak punya pasangan (salah ketik nama)
const known = new Set([
  ...Object.keys(grammarNotes).filter((k) => !k.startsWith('_')),
  ...Object.keys(bunpouExtra).filter((k) => !k.startsWith('_')),
]);
for (const k of Object.keys(en)) {
  if (!known.has(k)) errors.push(`kunci asing (tidak ada di data): ${k}`);
}

console.log(`grammarNotes dilengkapi: ${touchedG}`);
console.log(`bunpouExtra dilengkapi : ${touchedX}`);
console.log(`masalah: ${errors.length}`);

if (errors.length) {
  console.error('\n✗ DIBATALKAN — tidak ada file yang ditulis:');
  errors.forEach((e) => console.error('  ' + e));
  process.exit(1);
}

writeFileSync('src/data/grammarNotes.json', JSON.stringify(grammarNotes, null, 1) + '\n');
writeFileSync('src/data/bunpouExtra.json', JSON.stringify(bunpouExtra, null, 1) + '\n');
console.log('\n✓ kedua file ditulis');
