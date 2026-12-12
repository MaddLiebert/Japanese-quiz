// Cek kandidat spesifik: bentuk + bacaan harus ada di JMdict.
// Dipakai untuk kanji yang worksheet otomatisnya kosong / bacaannya salah.
import { readFileSync } from 'node:fs';

const jm = JSON.parse(readFileSync('.hermes/_jmdict.json', 'utf8'));

const jmForm = new Map();
for (const w of jm.words) {
  if (!w.kanji?.length || !w.kana?.length) continue;
  for (const kn of w.kanji) {
    if (!/^[\u4e00-\u9fff]+$/.test(kn.text)) continue;
    if (jmForm.has(kn.text)) continue;
    jmForm.set(kn.text, {
      kana: w.kana.map((k) => k.text),
      gloss: (w.sense?.[0]?.gloss || []).map((g) => g.text).filter(Boolean),
      common: kn.common === true,
    });
  }
}

const checks = process.argv.slice(2);
for (const form of checks) {
  const hit = jmForm.get(form);
  if (!hit) {
    console.log(`✗ ${form}  TIDAK ADA di JMdict`);
  } else {
    console.log(`✓ ${form}  kana=[${hit.kana.join(', ')}]  common=${hit.common}  gloss="${hit.gloss.slice(0, 2).join('; ')}"`);
  }
}
