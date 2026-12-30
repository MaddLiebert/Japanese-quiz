// ─────────────────────────────────────────────────────────────────────────────
// chapterQuiz.js — bank soal kuis per bab MNN, DISUSUN DARI MATERI BAB ITU.
//
// MASALAH YANG DIPERBAIKI:
// Kuis kurikulum dulu cuma menarik `chapter.grammarIds` dari grammar.json.
// Akibatnya bab 2 cuma dapat 1 soal (grammarIds: ['g_no_possession']), bab
// 3/20/22/25 dapat 0 soal, dan soal itu pun cuma nanya partikel — 文型, 例文,
// 会話, 語彙 yang baru dibaca tidak pernah diuji. Padahal semua materi itu
// sudah ada di curriculum.json + curriculumMeanings.json.
//
// SEKARANG tiap bab punya soal dari empat bagian yang dibaca pemain:
//   文型  kalimat pola buku → rumus/pola yang dipakai
//   例文  kalimat contoh → artinya
//   会話  baris percakapan → artinya
//   語彙  kata bab → artinya
//
// ATURAN KESELAMATAN SOAL (semua dicek mekanis, bukan ditebak):
//   1. Soal 文型 hanya dibuat kalau pola BENAR-BENAR ada di kalimat 文型 buku
//      (kecuali pola yang memang tidak punya pola teks, mis. 普通形 — di situ
//      pertanyaannya murni "kalimat ini pakai pola apa"). Pemetaan note yang
//      salah (mis. bab 24 → てあります) otomatis dilewati, bukan menghasilkan
//      soal yang mengajarkan hal yang salah.
//   2. Opsi selalu unik (teks tidak boleh kembar) dan jawaban benar ada di
//      dalamnya. Kalau tidak cukup pengganggu → soal dibuang, bukan dipaksa.
//   3. Semua teks diambil dari data buku — tidak ada kalimat karangan.
//
// Modul MURNI: tanpa React, tanpa import JSON. Data masuk lewat parameter
// (aturan repo: modul yang diuji `node --test` tidak boleh import JSON).
// ─────────────────────────────────────────────────────────────────────────────

import { buildPatternRegex, SINGLE_PARTICLES, isInsideWord, isPatternless } from './targetPatterns.js';
import { shuffle } from '../quiz/questionBuilder.js';

// Batas kanan untuk pola 1 karakter non-partikel: harus diikuti spasi /
// tanda baca / akhir kalimat. Tanpa ini, 広くて → dianggap く.
//
// ⚠️ `[` dan `]` WAJIB di-escape. Versi lama menulis `[]` mentah di dalam
// character class → class-nya tertutup lebih awal, sisanya jadi literal
// `…・]/`, dan regex-nya TIDAK PERNAH cocok. Akibatnya semua pola 1 karakter
// (な, つ, て, の, と) ditolak → 7 文型 hilang dari kuis tanpa error.
const AFTER_BOUNDARY = /[\s　、。！？「」『』（）()［］\[\]…・]/;

// Label bagian — dipakai UI untuk menandai soal ini dari bagian mana.
export const KIND_LABEL = {
  bunpou: { jp: '文型', id: 'Pola', en: 'Pattern' },
  reibun: { jp: '例文', id: 'Contoh', en: 'Example' },
  kaiwa: { jp: '会話', id: 'Percakapan', en: 'Conversation' },
  kotoba: { jp: '語彙', id: 'Kosakata', en: 'Vocabulary' },
};

const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * Cari satu pola di dalam kalimat — dengan aturan batas kata.
 * @returns {{index:number,length:number,text:string}|null}
 */
export function findPattern(text, pattern) {
  if (!text || !pattern) return null;
  const re = buildPatternRegex([pattern]);
  if (!re) return null;
  re.lastIndex = 0;
  let m;
  while ((m = re.exec(text)) !== null) {
    const hit = m[0];
    if (hit.length === 0) { re.lastIndex += 1; continue; }
    // partikel tunggal: tolak kalau ternyata bagian dari kata lain (おはよう)
    if (SINGLE_PARTICLES.has(pattern) && isInsideWord(text, m.index, hit)) continue;
    // pola 1 karakter non-partikel: harus diikuti batas kata (く di 広くて ditolak)
    if (pattern.length === 1 && !SINGLE_PARTICLES.has(pattern)) {
      const next = text[m.index + hit.length];
      if (next && !AFTER_BOUNDARY.test(next)) continue;
    }
    return { index: m.index, length: hit.length, text: hit };
  }
  return null;
}

/**
 * Bersihkan teks buku untuk ditampilkan sebagai soal:
 *   ［あなたは］ → あなたは        (kurung siku = kata opsional)
 *   …。（では）  → …。              (catatan alternatif di ujung 文型)
 */
export function cleanPrompt(text) {
  return String(text || '')
    .replaceAll('［', '').replaceAll('］', '')
    .replaceAll('[', '').replaceAll(']', '')
    .replace(/（[^）]*）\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const opt = (id, text, textEn) => ({ id, text: String(text || ''), textEn: String(textEn || text || '') });

// Kemiripan dua RUMUS pola (bigram Jaccard, 0..1).
//
// Kenapa perlu: pengganggu diambil dari seluruh rumus kurikulum, dan beberapa
// rumus cuma beda akhiran:
//   "kata kerja (masu-stem) + ました"  vs  "kata kerja (masu-stem) + ません"
//   "… + ことが あります"            vs  "… + ことが ありません"
// Dua-duanya bisa masuk slot yang sama secara tata bahasa, dan pemain yang
// paham bedanya tetap bisa terkecoh karena teksnya 90% sama. Opsi seperti itu
// dibuang dari pengganggu — soal lebih baik pakai rumus yang jelas berbeda.
const FORMULA_SIMILARITY_MAX = 0.62;

const normFormula = (s) => String(s || '').replace(/[\s　（）()／/・+、。？?….[\]—–-]/g, '').toLowerCase();

function bigrams(s) {
  const out = new Set();
  for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2));
  return out.size ? out : new Set([s]);
}

export function formulaSimilarity(a, b) {
  const A = bigrams(normFormula(a));
  const B = bigrams(normFormula(b));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter);
}

// Ambil `count` opsi unik: jawaban benar + pengganggu. Null kalau kurang.
// `guardSimilar` = buang pengganggu yang rumusnya terlalu mirip jawaban.
function pickOptions(correct, pool, rng, count = 4, guardSimilar = false) {
  if (!correct || !norm(correct.text)) return null;
  const seen = new Set([norm(correct.text)]);
  const list = [correct];
  for (const cand of shuffle(pool || [], rng)) {
    if (list.length >= count) break;
    if (!cand) continue;
    const key = norm(cand.text);
    if (!key || seen.has(key)) continue;
    if (guardSimilar && formulaSimilarity(correct.text, cand.text) >= FORMULA_SIMILARITY_MAX) continue;
    seen.add(key);
    list.push(cand);
  }
  if (list.length < count) return null;
  return { list: shuffle(list, rng), correctId: correct.id };
}

// Daftar penjelasan pola bab ini (unik per note), urut seperti di buku.
export function chapterNoteList(chapter, ctx = {}) {
  const out = [];
  const seen = new Set();
  for (const b of chapter?.bunpou || []) {
    if (!b?.note || seen.has(b.note)) continue;
    seen.add(b.note);
    const note = ctx.notes?.[b.note];
    if (!note) continue;
    out.push({
      key: b.note,
      pola: note.pola || '',
      pola_en: note.pola_en || note.pola || '',
      desc: note.desc || '',
      desc_en: note.desc_en || '',
      ex: note.ex || [],
      patterns: note.patterns || ctx.patterns?.[b.note] || [],
    });
  }
  return out;
}

// ── 文型: kalimat pola buku → rumusnya ──────────────────────────────────────
// Kenapa "rumus", bukan cloze partikel: cloze partikel gampang punya dua
// jawaban sah (わたしは/わたしも がくせいです dua-duanya gramatikal). Rumus
// tidak punya masalah itu, dan justru itu yang ditampilkan di halaman baca.
export function buildBunpouQuestions(chapter, ctx = {}) {
  const notes = chapterNoteList(chapter, ctx);
  const byKey = new Map(notes.map((n) => [n.key, n]));
  if (!byKey.size) return [];

  const formulas = notes
    .map((n) => opt(n.key, n.pola, n.pola_en))
    .filter((o) => o.text && o.text !== o.textEn);
  const globalFormulas = (ctx.globalFormulas || []).filter((o) => !byKey.has(o.id));
  const out = [];

  for (const b of chapter.bunpou || []) {
    const note = byKey.get(b.note);
    if (!note || !note.pola) continue;
    const prompt = cleanPrompt(b.text);
    if (!prompt) continue;

    // Pola yang punya pola teks WAJIB benar-benar muncul di kalimat. Kalau
    // tidak muncul → pemetaan note salah, soal tidak dibuat (lebih baik
    // kosong daripada mengajarkan pola yang tidak ada di kalimat itu).
    // `isPatternless` = note yang memang tidak punya penanda teks (普通形,
    // きれいです, 1年 います) → soalnya dibuat dari rumus saja.
    let hit = null;
    if (note.patterns.length) {
      hit = note.patterns.map((p) => ({ p, m: findPattern(prompt, p) })).find((x) => x.m) || null;
      if (!hit) continue;
    } else if (!isPatternless(b.note)) {
      // note tanpa pola teks tapi tidak terdaftar → mapping mencurigakan
      continue;
    }

    const correct = opt(note.key, note.pola, note.pola_en);
    const pool = [...formulas.filter((f) => f.id !== note.key), ...globalFormulas];
    const picked = pickOptions(correct, pool, ctx.rng, 4, true);
    if (!picked) continue;

    out.push({
      id: `mnn_c${chapter.chapter}_b${b.no}`,
      kind: 'bunpou',
      prompt,
      highlight: hit?.p || '',
      options: picked.list,
      correctId: picked.correctId,
      explain: {
        pola: note.pola,
        pola_en: note.pola_en,
        desc: note.desc,
        desc_en: note.desc_en,
        ex: note.ex[0] || null,
      },
    });
  }
  return out;
}

// ── 例文 / 会話: kalimat → artinya ──────────────────────────────────────────
// Arti diambil dari curriculumMeanings (terjemahan buku), BUKAN dikarang.
function meaningPool(ctx) {
  const m = ctx.meanings || {};
  const pool = [];
  const push = (meaning) => {
    if (!meaning?.m_id?.trim() || !meaning?.m_en?.trim()) return;
    pool.push(opt(`m:${norm(meaning.m_id)}`, meaning.m_id, meaning.m_en));
  };
  for (const x of m.reibun || []) push(x);
  for (const x of m.kaiwa || []) push(x);
  return pool;
}

export function buildReibunQuestions(chapter, ctx = {}) {
  const meanings = ctx.meanings?.reibun || [];
  const pool = meaningPool(ctx);
  const out = [];
  (chapter.reibun || []).forEach((r, idx) => {
    const m = meanings[idx];
    if (!m) return;
    const prompt = cleanPrompt(r.text);
    if (!prompt) return;
    const correct = opt(`r${r.no}`, m.m_id, m.m_en);
    const picked = pickOptions(correct, pool.filter((o) => o.id !== correct.id), ctx.rng);
    if (!picked) return;
    out.push({
      id: `mnn_c${chapter.chapter}_r${r.no}`,
      kind: 'reibun',
      prompt,
      options: picked.list,
      correctId: picked.correctId,
      explain: { meaningId: m.m_id, meaningEn: m.m_en },
    });
  });
  return out;
}

export function buildKaiwaQuestions(chapter, ctx = {}) {
  const lines = chapter.conversation?.lines || [];
  const meanings = ctx.meanings?.kaiwa || [];
  const pool = meaningPool(ctx);
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const m = meanings[i];
    if (!l || !m) continue;
    const prompt = cleanPrompt(l.text);
    if (!prompt) continue;
    const correct = opt(`k${i}`, m.m_id, m.m_en);
    const picked = pickOptions(correct, pool.filter((o) => o.id !== correct.id), ctx.rng);
    if (!picked) continue;
    out.push({
      id: `mnn_c${chapter.chapter}_k${i}`,
      kind: 'kaiwa',
      prompt,
      speaker: l.speaker || '',
      options: picked.list,
      correctId: picked.correctId,
      explain: { meaningId: m.m_id, meaningEn: m.m_en },
    });
  }
  return out;
}

// ── 語彙: kata bab → artinya ────────────────────────────────────────────────
// Kata afiks (〜さん) dan frasa panjang dibuang: artinya ("akhiran sapaan
// hormat") tidak bisa jadi soal pilihan yang adil.
export function kotobaUsable(w) {
  if (!w?.w || !w?.m || !w?.en) return false;
  const s = String(w.w);
  if (/[〜～]/.test(s)) return false;
  if (/\s|　/.test(s)) return false;
  if (s.length > 8) return false;
  return true;
}

export function buildKotobaQuestions(chapter, ctx = {}) {
  // Index asli dipertahankan supaya id soal = id kartu 語彙 di Learn
  // (`mnn_c<bab>_<i>`) → progres SRS-nya nyambung dengan Review.
  const entries = (chapter.kotoba || [])
    .map((w, i) => ({ w, i }))
    .filter(({ w }) => kotobaUsable(w));
  const pool = entries.map(({ w, i }) => opt(`w${i}`, w.m, w.en));
  const out = [];
  const usedMeaning = new Set();
  for (const { w, i } of entries) {
    const key = norm(w.m);
    if (usedMeaning.has(key)) continue;   // arti kembar dalam satu bab → lewati
    const correct = opt(`w${i}`, w.m, w.en);
    const picked = pickOptions(correct, pool.filter((o) => o.id !== correct.id), ctx.rng);
    if (!picked) continue;
    usedMeaning.add(key);
    out.push({
      id: `mnn_c${chapter.chapter}_${i}`,
      kind: 'kotoba',
      prompt: w.k || w.w,
      word: { k: w.k || '', w: w.w },
      options: picked.list,
      correctId: picked.correctId,
      explain: { meaningId: w.m, meaningEn: w.en },
    });
  }
  return out;
}

// ── Susun seluruh bank soal satu bab ───────────────────────────────────────
export function buildChapterQuizPool(chapter, ctx = {}) {
  return {
    bunpou: buildBunpouQuestions(chapter, ctx),
    reibun: buildReibunQuestions(chapter, ctx),
    kaiwa: buildKaiwaQuestions(chapter, ctx),
    kotoba: buildKotobaQuestions(chapter, ctx),
  };
}

// Ambil `count` item merata dari satu daftar (bukan cuma awal).
function spread(list, count) {
  if (count <= 0 || !list.length) return [];
  if (list.length <= count) return [...list];
  const out = [];
  const step = list.length / count;
  for (let i = 0; i < count; i++) out.push(list[Math.floor(i * step)]);
  return out;
}

// Batas soal per bagian untuk satu sesi. Semua 文型 ikut (2–6 per bab),
// 例文/会話/語彙 diambil merata supaya materinya terwakili, bukan cuma awal.
export const SESSION_QUOTA = { bunpou: 8, reibun: 4, kaiwa: 4, kotoba: 8 };

export function pickChapterQuiz(pool, { rng = Math.random, quota = SESSION_QUOTA } = {}) {
  const picked = [
    ...spread(pool.bunpou || [], quota.bunpou),
    ...spread(pool.reibun || [], quota.reibun),
    ...spread(pool.kaiwa || [], quota.kaiwa),
    ...spread(pool.kotoba || [], quota.kotoba),
  ];
  return shuffle(picked, rng);
}

export function buildChapterQuiz(chapter, ctx = {}, opts = {}) {
  const pool = buildChapterQuizPool(chapter, ctx);
  return pickChapterQuiz(pool, opts);
}
