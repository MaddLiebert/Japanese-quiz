// Algoritma furigana: tandai bacaan untuk setiap kanji dalam sebuah kalimat.
//
// ⚠️ PRINSIP: JANGAN SALAH BACA. Lebih baik tanpa furigana daripada salah.
// Furigana yang salah membuat pemain belajar bacaan yang keliru, dan tidak ada
// yang menangkap. Tiga bug nyata yang sudah ditemukan & dikunci:
//
//   作(さく)った      → harusnya つくった  (JMdict kanji tunggal pakai onyomi)
//   大(おおきい)きい   → harusnya おお      (kunyomi utuh + okurigana)
//   来(く)ました      → harusnya きました   (来 tidak beraturan: くる/きます)
//
// Aturan yang dipakai:
//   1. Cari kecocokan TERPANJANG dulu (食べ物 sebelum 食べ).
//   2. Kanji tunggal TIDAK diberi bacaan kalau:
//      - didahului angka (1年 = いちねん, bukan とし)
//      - kanji itu tidak beraturan (来: くる / きます)
//   3. Kanji yang tidak ada di kamus → biarkan tanpa furigana.

const KANJI = /[\u4e00-\u9faf\u3400-\u4dbf\uf900-\ufaff々〆]/;
const DIGIT = /[0-9０-９一二三四五六七八九十百千万億]/;

// Kanji yang bacaan tunggalnya TIDAK bisa ditebak dari kunyomi karena
// konjugasinya berubah (tidak beraturan).
const IRREGULAR_SINGLE = new Set(['来']);

export function hasKanji(text) {
  return KANJI.test(String(text || ''));
}

const MAX_LEN = 8;

/**
 * @param {string} text  kalimat Jepang
 * @param {Record<string,string>} dict  kamus kanji→kana
 * @returns {Array<{t:string, r:string|null}>}
 */
export function annotate(text, dict) {
  const s = String(text || '');
  const out = [];
  let buf = '';

  const flush = () => {
    if (buf) { out.push({ t: buf, r: null }); buf = ''; }
  };

  let i = 0;
  while (i < s.length) {
    if (!KANJI.test(s[i])) {
      buf += s[i];
      i += 1;
      continue;
    }

    let matched = null;
    const limit = Math.min(MAX_LEN, s.length - i);
    for (let len = limit; len >= 1; len--) {
      const cand = s.slice(i, i + len);
      if (!KANJI.test(cand[0])) continue;
      const reading = dict[cand];
      if (!reading) continue;

      // --- pengaman untuk kanji tunggal ---
      if (cand.length === 1) {
        // (a) didahului angka → hampir pasti onyomi, bukan kunyomi
        const prev = i > 0 ? s[i - 1] : '';
        if (DIGIT.test(prev)) continue;
        // (b) kanji tidak beraturan
        if (IRREGULAR_SINGLE.has(cand)) continue;
      }

      matched = { text: cand, reading };
      break;
    }

    if (matched) {
      flush();
      out.push({ t: matched.text, r: matched.reading });
      i += matched.text.length;
    } else {
      buf += s[i];
      i += 1;
    }
  }
  flush();

  return out;
}

// Hitung berapa banyak KANJI yang berhasil dapat bacaan (untuk uji cakupan).
export function coverage(text, dict) {
  const segs = annotate(text, dict);
  let kanjiTotal = 0;
  let kanjiCovered = 0;
  for (const s of segs) {
    const k = (s.t.match(/[\u4e00-\u9faf\u3400-\u4dbf\uf900-\ufaff々〆]/g) || []).length;
    kanjiTotal += k;
    if (s.r) kanjiCovered += k;
  }
  return { kanjiTotal, kanjiCovered };
}
