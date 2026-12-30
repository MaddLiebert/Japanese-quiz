// chapterQuizData.js — memuat data JSON lalu menyusun konteks untuk
// chapterQuiz.js (modul murni). Semua pembacaan JSON ada di sini supaya
// chapterQuiz.js tetap bisa diuji `node --test` tanpa import JSON.
import curriculum from "../../data/curriculum.json";
import grammarData from "../../data/grammar.json";
import chapterMeanings from "../../data/curriculumMeanings.json";
import { getBunpouNote } from "./bunpouNote";
import { targetPatterns } from "./targetPatterns";

const GRAMMAR_BY_ID = new Map(grammarData.map((g) => [g.id, g]));

// Semua note unik di kurikulum (g:… / x:…) → { pola, pola_en, desc, desc_en, ex, patterns }.
const NOTES = (() => {
  const map = {};
  for (const ch of curriculum.chapters) {
    for (const b of ch.bunpou || []) {
      if (!b?.note || map[b.note]) continue;
      const n = getBunpouNote(b.note);
      if (!n) continue;
      map[b.note] = {
        pola: n.pola || "",
        pola_en: n.pola_en || "",
        desc: n.desc || "",
        desc_en: n.desc_en || "",
        ex: n.ex || [],
        patterns: targetPatterns(b.note, { grammarById: GRAMMAR_BY_ID }),
      };
    }
  }
  return map;
})();

// Rumus semua pola di kurikulum — dipakai sebagai pengganggu lintas bab
// supaya opsinya tetap pola yang benar-benar dipelajari (bukan teks asing).
const GLOBAL_FORMULAS = (() => {
  const seen = new Set();
  const out = [];
  for (const [key, n] of Object.entries(NOTES)) {
    if (!n.pola || seen.has(n.pola)) continue;
    seen.add(n.pola);
    out.push({ id: key, text: n.pola, textEn: n.pola_en || n.pola });
  }
  return out;
})();

export function getChapterQuizContext(chapterNo) {
  const chapter = curriculum.chapters.find((c) => c.chapter === Number(chapterNo));
  if (!chapter) return null;
  return {
    chapter,
    notes: NOTES,
    globalFormulas: GLOBAL_FORMULAS,
    meanings: chapterMeanings[String(chapter.chapter)] || {},
  };
}

export function getChapterQuizPool(chapterNo) {
  const ctx = getChapterQuizContext(chapterNo);
  if (!ctx) return null;
  return ctx;
}
