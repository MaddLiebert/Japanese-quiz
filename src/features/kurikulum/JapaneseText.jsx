import { annotate } from "./furiganaText";
import { alignReading } from "./kotobaFurigana";
import { buildPatternRegex, SINGLE_PARTICLES, isInsideWord } from "./targetPatterns";
import readingDict from "../../data/readingDict.json";

// Render teks Jepang dengan furigana + garis bawah pada pola target.
//
// Kenapa satu komponen: garis bawah dan furigana harus bekerja BERSAMAAN pada
// kalimat yang sama. Kalau dipisah (satu komponen untuk underline, satu untuk
// furigana), keduanya harus mem-parse teks yang sama dua kali dan hasilnya bisa
// tidak sinkron.
//
// Cara kerja:
//   1. annotate() memecah kalimat jadi potongan kanji (dengan bacaan) dan kana.
//   2. Setiap potongan dicek: apakah mengandung `highlight` (pola target bab)?
//      Kalau ya, potong lagi supaya HANYA bagian target yang bergaris bawah.
//   3. Kanji dirender sebagai <ruby>; sisanya <span>.

/**
 * Furigana untuk satu entri 語彙.
 *
 * Beda dengan <JapaneseText>: di sini kita TIDAK menebak lewat kamus. Data buku
 * sudah menyimpan pasangan pasti { k: bentuk kanji, w: bacaan kana }, jadi
 * bacaan tinggal diselaraskan. Ini mencegah 〜人 terbaca ひと (harusnya じん)
 * dan 〜円 terbaca まる (harusnya えん) — 224 kata sempat salah baca.
 */
export function KotobaFurigana({ k, w }) {
  if (!k) return <>{w}</>;

  const parts = alignReading(k, w);
  // tidak bisa diselaraskan (mis. お手洗い vs トイレ) → tampilkan kanji saja,
  // JANGAN paksakan furigana yang salah
  if (!parts) return <>{k}</>;

  return (
    <>
      {parts.map((p, i) =>
        p.r ? (
          <ruby key={i}>
            {p.t}
            <rt className="text-[0.55em] font-normal text-sumi/55">{p.r}</rt>
          </ruby>
        ) : (
          <span key={i}>{p.t}</span>
        )
      )}
    </>
  );
}

/**
 * Versi yang menangani BEBERAPA pola sekaligus — dipakai di 例文 & 会話, di mana
 * satu kalimat bisa memuat lebih dari satu pola bab (mis. に + で + と).
 * Pola diurutkan dari terpanjang supaya てください menang atas て.
 *
 * @param {object} props
 * @param {string} props.text
 * @param {string[]} props.patterns
 * @param {boolean} [props.furigana]
 */
export function MultiHighlight({ text, patterns = [], furigana = true }) {
  if (!text) return null;
  const re = buildPatternRegex(patterns || []);
  if (!re) return <JapaneseText text={text} furigana={furigana} />;

  // pecah dengan regex; bagian yang cocok = target
  const chunks = [];
  let last = 0;
  let m;
  re.lastIndex = 0;
  while ((m = re.exec(text)) !== null) {
    const hitText = m[0];
    // partikel tunggal: tolak kalau ternyata bagian dari kata lain (おはよう)
    if (SINGLE_PARTICLES.has(hitText) && isInsideWord(text, m.index, hitText)) {
      continue;
    }
    if (m.index > last) chunks.push({ t: text.slice(last, m.index), hit: false });
    chunks.push({ t: hitText, hit: true });
    last = m.index + hitText.length;
    if (hitText.length === 0) re.lastIndex += 1;   // jaga-jaga loop tak berhenti
  }
  if (last < text.length) chunks.push({ t: text.slice(last), hit: false });
  if (!chunks.length) chunks.push({ t: text, hit: false });

  return (
    <span>
      {chunks.map((c, i) =>
        c.hit ? (
          <span
            key={i}
            className="underline decoration-shu decoration-[2.5px] underline-offset-[3px] font-bold"
          >
            {c.t}
          </span>
        ) : (
          <JapaneseText key={i} text={c.t} furigana={furigana} />
        )
      )}
    </span>
  );
}

export function JapaneseText({ text, highlight, furigana = true, className = "" }) {
  if (!text) return null;

  const segs = furigana ? annotate(text, readingDict) : [{ t: text, r: null }];

  // pecah tiap segmen kalau mengandung pola target
  const parts = [];
  for (const s of segs) {
    if (!highlight || !s.t.includes(highlight)) {
      parts.push({ ...s, hit: false });
      continue;
    }
    // pecah: [sebelum][target][sesudah], bisa lebih dari satu kemunculan
    const pieces = s.t.split(highlight);
    pieces.forEach((piece, i) => {
      if (piece) parts.push({ t: piece, r: null, hit: false });
      if (i < pieces.length - 1) {
        // bagian target: kalau segmen ini punya bacaan, bacaan tetap menempel
        // di potongan kanji pertama supaya <ruby> tidak pecah.
        parts.push({ t: highlight, r: null, hit: true });
      }
    });
  }

  return (
    <span className={className}>
      {parts.map((p, i) => {
        const body = p.r ? (
          <ruby className="ruby-base">
            {p.t}
            <rt className="ruby-text text-[0.55em] opacity-70 select-none">{p.r}</rt>
          </ruby>
        ) : (
          p.t
        );

        if (!p.hit) return <span key={i}>{body}</span>;

        // garis bawah tebal + warna aksen supaya target bab kelihatan jelas
        return (
          <span
            key={i}
            className="underline decoration-shu decoration-[2.5px] underline-offset-[3px] font-bold"
          >
            {body}
          </span>
        );
      })}
    </span>
  );
}
