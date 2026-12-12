// Harvest kandidat contoh kata per kanji — HANYA exact-form match.
//
// Kenapa bukan kana-match: `二死 (にし)` bisa ketemu arti `西 = Barat` lewat kana
// yang sama, padahal 二死 = "dua out" (bisbol). `一回` dan `一階` sama-sama いっかい
// tapi artinya beda. Kana tidak unik → arti bisa nyasar. Ini persis kelas bug
// yang dilarang di scope ("Sumber data — WAJIB, jangan mengarang").
//
// Jadi: arti Indonesia hanya diambil kalau BENTUK KANJI-nya persis sama
// dengan entri di kotobaKanji.json (yang sudah punya meaning_id terkurasi).
import { readFileSync, writeFileSync } from 'node:fs';

const jm = JSON.parse(readFileSync('.hermes/_jmdict.json', 'utf8'));
const kotoba = JSON.parse(readFileSync('src/data/kotoba.json', 'utf8'));
const kotobaKanji = JSON.parse(readFileSync('src/data/kotobaKanji.json', 'utf8'));
const notes = JSON.parse(readFileSync('src/data/kanjiNotes.json', 'utf8'));
const kanji = JSON.parse(readFileSync('src/data/kanji.json', 'utf8'));

const kArr = (Array.isArray(kanji) ? kanji : Object.values(kanji).flat()).filter((k) => k.char);

const byId = new Map(kotoba.map((c) => [c.id, c]));
// exact form -> { r, m }  (sumber: proyek sendiri, terkurasi)
const curated = new Map();
for (const [id, v] of Object.entries(kotobaKanji)) {
  const c = byId.get(id);
  if (c?.meaning_id) curated.set(v.k, { r: v.r, m: c.meaning_id, id });
}

// JMdict index: form -> kana resmi (untuk validasi bacaan)
const jmForm = new Map();
for (const w of jm.words) {
  if (!w.kanji?.length || !w.kana?.length) continue;
  for (const kn of w.kanji) {
    if (!/^[\u4e00-\u9fff]+$/.test(kn.text)) continue;
    if (!jmForm.has(kn.text)) {
      jmForm.set(kn.text, {
        kana: w.kana.map((k) => k.text),
        gloss: (w.sense?.[0]?.gloss || []).map((g) => g.text).filter(Boolean),
        common: kn.common === true,
      });
    }
  }
}

const report = { generated: new Date().toISOString(), kanji: {}, summary: {} };
let totalPicked = 0;
const stillShort = [];

for (const k of kArr) {
  const existing = (notes[k.id]?.ex || []).map((e) => e.w);
  const existingSet = new Set(existing);
  const need = Math.max(0, 4 - existing.length);

  const cands = [];
  for (const [form, cur] of curated) {
    if (!form.includes(k.char)) continue;
    if (existingSet.has(form)) continue;
    const jmHit = jmForm.get(form);
    // verifikasi: bentuk ada di JMdict DAN bacaan kurasi cocok dengan salah satu bacaan JMdict
    const readingOk = jmHit ? jmHit.kana.includes(cur.r) : false;
    cands.push({
      w: form,
      k: cur.r,
      m: cur.m,
      src: 'kotobaKanji',
      inJmdict: !!jmHit,
      readingOk,
      gloss: jmHit ? jmHit.gloss.slice(0, 2).join('; ') : '',
      common: jmHit?.common ?? false,
      len: form.length,
    });
  }

  // prioritas: lolos verifikasi JMdict → common → kata lebih pendek (lebih umum)
  cands.sort((a, b) => {
    if (a.readingOk !== b.readingOk) return a.readingOk ? -1 : 1;
    if (a.inJmdict !== b.inJmdict) return a.inJmdict ? -1 : 1;
    if (a.common !== b.common) return a.common ? -1 : 1;
    return a.len - b.len;
  });

  const picked = cands.slice(0, Math.max(need, 3));
  report.kanji[k.id] = { char: k.char, have: existing.length, need, candidates: picked };
  totalPicked += picked.length;
  if (existing.length + picked.filter((c) => c.inJmdict).length < 4) {
    stillShort.push(`${k.char}(${existing.length}+${picked.filter((c) => c.inJmdict).length})`);
  }
}

report.summary = {
  kanji: kArr.length,
  totalPicked,
  verified: Object.values(report.kanji).flatMap((v) => v.candidates).filter((c) => c.inJmdict && c.readingOk).length,
  kanjiStillShort: stillShort.length,
  stillShort,
};

writeFileSync('.hermes/_kanji_candidates.json', JSON.stringify(report, null, 1));
console.log('kanji:', kArr.length);
console.log('kandidat terkumpul:', totalPicked);
console.log('lolos verifikasi JMdict (bentuk+bacaan):', report.summary.verified);
console.log('kanji masih <4:', stillShort.length, stillShort.join(' '));
