// Furigana untuk daftar KOSAKATA — pakai data buku, bukan kamus.
//
// ⚠️ KENAPA BUKAN ALGORITMA KAMUS:
// Di halaman 語彙 kita sudah punya pasangan pasti dari buku:
//   k = bentuk kanji   (〜人)
//   w = bacaan kana    (〜じん)
// Menebak lewat kamus justru MERUSAK data yang sudah benar: 〜人 jadi ひと
// (itu bacaan 人 sebagai kata sendiri, bukan sebagai akhiran kewarganegaraan),
// 〜円 jadi まる, 〜分 jadi わ. Tercatat 224 dari 662 kata salah baca.
//
// Jadi di sini kita SELARASKAN dua string yang sudah pasti benar, bukan menebak.
// Kalau tidak bisa diselaraskan (mis. お手洗い vs トイレ — beda kata sama sekali),
// JANGAN paksakan: tampilkan tanpa furigana. Lebih baik kosong daripada salah.

const KANJI = /[\u4e00-\u9faf\u3400-\u4dbf\uf900-\ufaff々〆]/;
const KANA = /[\u3040-\u309f\u30a0-\u30ff]/;

/**
 * Selaraskan bentuk kanji dengan bacaan kana-nya.
 *
 * Cara kerja: jalan bersamaan pada kedua string. Kana yang sama di kedua sisi
 * dianggap "jembatan" (okurigana). Bagian kanji di `k` dipetakan ke bagian
 * kana di `w` di antara dua jembatan.
 *
 * @param {string} k  bentuk kanji, mis. "〜人" atau "あの人"
 * @param {string} w  bacaan kana, mis. "〜じん" atau "あのひと"
 * @returns {Array<{t:string, r:string|null}>|null}  null kalau tidak bisa diselaraskan
 */
export function alignReading(k, w) {
  if (!k || !w) return null;
  if (k === w) return [{ t: k, r: null }];

  const out = [];
  let i = 0; // posisi di k
  let j = 0; // posisi di w

  while (i < k.length) {
    const ck = k[i];

    if (KANJI.test(ck)) {
      // kumpulkan rentetan kanji
      let end = i;
      while (end < k.length && KANJI.test(k[end])) end++;
      const kanjiRun = k.slice(i, end);

      // cari titik jembatan berikutnya: karakter kana pertama di k setelah
      // rentetan kanji ini, lalu cari posisinya di w mulai dari j
      let bridge = '';
      let bridgeAt = -1;
      for (let t = end; t < k.length; t++) {
        if (KANA.test(k[t])) { bridge = k[t]; bridgeAt = t; break; }
        break; // bukan kana → tidak ada jembatan
      }

      let reading;
      if (bridge) {
        const found = w.indexOf(bridge, j);
        if (found < 0) return null; // jembatan tidak ketemu → gagal selaras
        reading = w.slice(j, found);
        j = found;
      } else {
        // tidak ada jembatan → sisa w adalah bacaan kanji ini
        reading = w.slice(j);
        j = w.length;
      }

      if (!reading) return null; // kanji tanpa bacaan → mencurigakan, tolak
      out.push({ t: kanjiRun, r: reading });
      i = end;
      continue;
    }

    // bukan kanji: harus sama persis di kedua sisi
    if (k[i] !== w[j]) {
      // kasus khusus: angka di k, kana di w (1日 → ついたち). Tidak bisa
      // diselaraskan secara posisional → tolak, jangan menebak.
      return null;
    }
    out.push({ t: ck, r: null });
    i++;
    j++;
  }

  // sisa w yang tidak terpakai berarti bacaan tidak habis → tidak cocok
  if (j !== w.length) return null;

  return out;
}

/**
 * Gabungkan hasil selaraskan menjadi string bacaan (untuk verifikasi).
 * @param {Array<{t:string,r:string|null}>} parts
 */
export function joinReading(parts) {
  if (!parts) return null;
  return parts.map((p) => (p.r ? p.r : p.t)).join('');
}

/**
 * Apakah kata ini bisa ditampilkan dengan furigana yang benar?
 * Dipakai untuk memutuskan render ruby vs teks biasa.
 */
export function canFurigana(k, w) {
  const parts = alignReading(k, w);
  return Boolean(parts && parts.some((p) => p.r));
}
