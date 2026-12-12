import grammarNotes from "../../data/grammarNotes.json";
import bunpouExtra from "../../data/bunpouExtra.json";

// Ambil penjelasan untuk satu 文型.
//
// Kenapa dua sumber: 52 pola sudah punya penjelasan di grammarNotes.json (dipakai
// bank grammar), tapi 5 pola (bab 3, 20, 22, 25) belum ada padanannya di bank.
// Itu gw tulis di bunpouExtra.json dengan format yang sama, supaya halaman baca
// tetap bisa menjelaskan SEMUA pola — bukan cuma yang kebetulan ada di bank.
//
// Kalau `note` kosong atau kuncinya tidak ketemu → return null, dan pemanggil
// wajib fallback ke teks 文型 buku. Jangan sampai halaman kosong tanpa alasan.

export function getBunpouNote(note) {
  if (!note || typeof note !== "string") return null;
  const [kind, id] = note.split(":");
  if (!id) return null;

  const source = kind === "x" ? bunpouExtra : grammarNotes;
  const entry = source[id];
  if (!entry || !entry.desc) return null;

  return {
    id,
    pola: entry.pola || "",
    pola_en: entry.pola_en || "",
    desc: entry.desc,
    desc_en: entry.desc_en || "",
    ex: Array.isArray(entry.ex) ? entry.ex : [],
  };
}
