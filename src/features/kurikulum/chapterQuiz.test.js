import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Guard bank soal kuis bab (chapterQuiz.js).
//
// MASALAH YANG DIKUNCI:
// Kuis kurikulum dulu cuma menarik `chapter.grammarIds` dari grammar.json.
// Bab 2 dapat 1 soal, bab 3/20/22/25 dapat 0 soal, dan soal yang ada cuma
// menanya partikel — 文型, 例文, 会話, 語彙 yang baru dibaca tidak pernah diuji.
//
// SEKARANG kuis disusun dari MATERI bab (4 bagian). Test ini mengunci:
//   A. tiap bab menghasilkan bank soal dari 4 bagian
//   B. soal 文型 hanya dibuat kalau polanya BENAR-BENAR ada di kalimat buku
//      (mapping note yang salah → soal dilewati, bukan mengajarkan hal salah)
//   C. tiap soal: 4 opsi unik, jawaban benar ada di dalamnya
//   D. pengganggu rumus tidak boleh nyaris kembar dengan jawaban
//   E. pemetaan note tiap 文型 buku cocok dengan polanya (audit sumber)

const ROOT = process.cwd();
const read = (f) => JSON.parse(readFileSync(join(ROOT, f), "utf8"));

const cur = read("src/data/curriculum.json");
const grammar = read("src/data/grammar.json");
const meanings = read("src/data/curriculumMeanings.json");
const gn = read("src/data/grammarNotes.json");
const be = read("src/data/bunpouExtra.json");

const {
  buildChapterQuizPool,
  buildBunpouQuestions,
  pickChapterQuiz,
  formulaSimilarity,
  cleanPrompt,
  findPattern,
} = await import("./chapterQuiz.js");
const { targetPatterns, isPatternless } = await import("./targetPatterns.js");

const grammarById = new Map(grammar.map((g) => [g.id, g]));

// Rakit ctx seperti yang dilakukan chapterQuizData.js (tanpa import JSON di
// modul murni — aturan repo).
const notes = {};
for (const ch of cur.chapters) {
  for (const b of ch.bunpou) {
    if (!b.note || notes[b.note]) continue;
    const [kind, id] = b.note.split(":");
    const n = (kind === "x" ? be : gn)[id];
    if (!n) continue;
    notes[b.note] = { ...n, patterns: targetPatterns(b.note, { grammarById }) };
  }
}

const seenFormula = new Set();
const globalFormulas = [];
for (const [key, n] of Object.entries(notes)) {
  if (!n.pola || seenFormula.has(n.pola)) continue;
  seenFormula.add(n.pola);
  globalFormulas.push({ id: key, text: n.pola, textEn: n.pola_en || n.pola });
}

const ctxFor = (ch) => ({
  notes,
  globalFormulas,
  meanings: meanings[String(ch.chapter)] || {},
});

const lcg = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);

// ── A. kelengkapan bank soal ────────────────────────────────────────────────

test("tiap bab punya soal dari keempat bagian materi", () => {
  const bad = [];
  for (const ch of cur.chapters) {
    const pool = buildChapterQuizPool(ch, ctxFor(ch));
    if (!pool.bunpou.length) bad.push(`bab ${ch.chapter}: 文型 kosong`);
    if (!pool.reibun.length) bad.push(`bab ${ch.chapter}: 例文 kosong`);
    if (!pool.kaiwa.length) bad.push(`bab ${ch.chapter}: 会話 kosong`);
    if (!pool.kotoba.length) bad.push(`bab ${ch.chapter}: 語彙 kosong`);
  }
  assert.deepEqual(bad, []);
});

test("sesi kuis tiap bab minimal 15 soal", () => {
  const bad = [];
  for (const ch of cur.chapters) {
    const pool = buildChapterQuizPool(ch, ctxFor(ch));
    const sesi = pickChapterQuiz(pool, { rng: lcg(ch.chapter * 31) });
    if (sesi.length < 15) bad.push(`bab ${ch.chapter}: cuma ${sesi.length} soal`);
  }
  assert.deepEqual(bad, []);
});

test("semua 文型 buku dapat soal (kecuali pola tanpa penanda teks)", () => {
  // bab 19 #4 «一度も ありません。» adalah potongan 例文 yang kehilangan
  // たことが — note-nya benar, tapi teksnya tidak bisa dicocokkan substring.
  const dikecualikan = new Set(["mnn_c19_b4"]);
  const bad = [];
  for (const ch of cur.chapters) {
    const got = new Set(buildBunpouQuestions(ch, ctxFor(ch)).map((q) => q.id));
    for (const b of ch.bunpou) {
      if (b.source !== "buku") continue;
      const id = `mnn_c${ch.chapter}_b${b.no}`;
      if (got.has(id) || dikecualikan.has(id)) continue;
      bad.push(`bab ${ch.chapter} 文型 ${b.no} (${b.note}): ${b.text}`);
    }
  }
  assert.deepEqual(bad, []);
});

// ── B. soal 文型 harus sesuai kalimat buku ─────────────────────────────────

test("soal 文型 hanya dibuat kalau polanya ada di kalimat (kecuali tanpa pola teks)", () => {
  const bad = [];
  for (const ch of cur.chapters) {
    for (const q of buildBunpouQuestions(ch, ctxFor(ch))) {
      const b = ch.bunpou.find((x) => `mnn_c${ch.chapter}_b${x.no}` === q.id);
      if (!b) continue;
      // note yang memang tidak punya penanda teks (普通形, きれいです, 1年 います)
      if (isPatternless(b.note)) continue;
      const pats = notes[b.note]?.patterns || [];
      const ok = pats.some((p) => findPattern(cleanPrompt(b.text), p));
      if (!ok) bad.push(`${q.id} [${b.note}]: pola ${JSON.stringify(pats)} tidak ada di «${q.prompt}»`);
    }
  }
  assert.deepEqual(bad, []);
});

test("isPatternless: note tanpa pola teks dikenali, note berpola tidak", () => {
  // daftar ini SATU sumber (EXTRA_CHAR) — dulu dua daftar terpisah dan
  // g_time_desu lolos dari yang satu sehingga soalnya hilang diam-diam.
  assert.equal(isPatternless("x:g_futsuu_kei"), true);
  assert.equal(isPatternless("x:g_duration"), true);
  assert.equal(isPatternless("x:g_time_desu"), true);
  assert.equal(isPatternless("x:g_tara"), false);
  assert.equal(isPatternless("g:g_wa_topic"), false);
  assert.equal(isPatternless(null), false);
});

test("setiap 文型 buku punya note yang penjelasannya memang pola kalimat itu", () => {
  // Kunci regresi mapping lama yang salah:
  //   bab 24 → てあります (padahal てあげる/もらう/くれる)
  //   bab 11 → に frekuensi (padahal kata bantu bilangan)
  //   bab 8  → に/く adverb (padahal kata sifat)
  const wajib = [
    [24, 1, "g:g_giveme_kureru"],
    [24, 2, "x:g_te_moraimasu"],
    [24, 3, "x:g_te_kuremasu"],
    [24, 4, "x:g_te_agemasu"],
    [11, 1, "x:g_counter"],
    [8, 1, "x:g_na_adj_desu"],
    [8, 3, "x:g_na_adj_noun"],
    [16, 1, "x:g_te_connect"],
    [16, 4, "x:g_adj_te"],
    [23, 2, "x:g_to_conditional"],
    [10, 3, "x:g_arimasu_topic"],
  ];
  const bad = [];
  for (const [no, bno, note] of wajib) {
    const ch = cur.chapters.find((c) => c.chapter === no);
    const b = ch.bunpou.find((x) => x.no === bno && x.source === "buku");
    if (!b || b.note !== note) bad.push(`bab ${no} #${bno}: ${b?.note} ≠ ${note}`);
  }
  assert.deepEqual(bad, []);
});

test("note bab 24 tidak lagi menunjuk てあります", () => {
  const ch = cur.chapters.find((c) => c.chapter === 24);
  const salah = ch.bunpou.filter((b) => b.note === "g:g_tearimasu");
  assert.deepEqual(salah, [], "bab 24 masih dipetakan ke てあります");
});

// ── C. keutuhan tiap soal ──────────────────────────────────────────────────

test("tiap soal punya 4 opsi unik dan jawaban benar ada di dalamnya", () => {
  const bad = [];
  for (const ch of cur.chapters) {
    const pool = buildChapterQuizPool(ch, ctxFor(ch));
    for (const q of Object.values(pool).flat()) {
      if (q.options.length !== 4) bad.push(`${q.id}: ${q.options.length} opsi`);
      const ids = new Set(q.options.map((o) => o.id));
      if (ids.size !== 4) bad.push(`${q.id}: id opsi kembar`);
      const texts = new Set(q.options.map((o) => o.text.trim().toLowerCase()));
      if (texts.size !== 4) bad.push(`${q.id}: teks opsi kembar`);
      if (!q.options.some((o) => o.id === q.correctId)) bad.push(`${q.id}: jawaban hilang`);
    }
  }
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} soal rusak`);
});

test("tiap soal punya penjelasan yang bisa ditampilkan", () => {
  const bad = [];
  for (const ch of cur.chapters) {
    const pool = buildChapterQuizPool(ch, ctxFor(ch));
    for (const q of Object.values(pool).flat()) {
      if (q.kind === "bunpou") {
        if (!q.explain?.pola?.trim()) bad.push(`${q.id}: pola kosong`);
        if (!q.explain?.desc?.trim()) bad.push(`${q.id}: desc kosong`);
      } else {
        if (!q.explain?.meaningId?.trim()) bad.push(`${q.id}: meaningId kosong`);
        if (!q.explain?.meaningEn?.trim()) bad.push(`${q.id}: meaningEn kosong`);
      }
    }
  }
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} soal tanpa penjelasan`);
});

// ── D. keadilan pengganggu rumus ───────────────────────────────────────────

test("pengganggu rumus tidak boleh nyaris kembar dengan jawaban", () => {
  // Regresi: «kata kerja (masu-stem) + ました» vs «… + ません» (0.86) dan
  // «… ことが あります» vs «… ことが ありません» (0.88) pernah jadi opsi
  // satu soal. Dua-duanya bisa masuk slot yang sama → soal tidak adil.
  const bad = [];
  for (const ch of cur.chapters) {
    for (const q of buildBunpouQuestions(ch, ctxFor(ch))) {
      const correct = q.options.find((o) => o.id === q.correctId);
      for (const o of q.options) {
        if (o.id === q.correctId) continue;
        const j = formulaSimilarity(correct.text, o.text);
        if (j >= 0.62) bad.push(`${q.id}: ${j.toFixed(2)} «${correct.text}» vs «${o.text}»`);
      }
    }
  }
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} pasangan opsi mirip`);
});

test("formulaSimilarity: rumus kembar = 1, rumus beda = rendah", () => {
  assert.equal(formulaSimilarity("A は B より + kata sifat", "A は B より + kata sifat"), 1);
  const beda = formulaSimilarity("topik + は + komentar", "kata kerja (bentuk て) + ください");
  assert.ok(beda < 0.3, `rumus beda dapat ${beda}`);
});

// ── E. susunan sesi ────────────────────────────────────────────────────────

test("sesi kuis mengambil semua bagian dan tidak mengulang soal", () => {
  const ch = cur.chapters[0];
  const pool = buildChapterQuizPool(ch, ctxFor(ch));
  const sesi = pickChapterQuiz(pool, { rng: lcg(7) });
  const ids = sesi.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length, "ada soal kembar dalam satu sesi");
  const kinds = new Set(sesi.map((q) => q.kind));
  assert.deepEqual([...kinds].sort(), ["bunpou", "kaiwa", "kotoba", "reibun"]);
});

test("semua 文型 bab ikut di sesi (bukan cuma sebagian)", () => {
  const ch = cur.chapters[2];
  const pool = buildChapterQuizPool(ch, ctxFor(ch));
  const sesi = pickChapterQuiz(pool, { rng: lcg(3) });
  const bunpouSesi = sesi.filter((q) => q.kind === "bunpou");
  assert.equal(bunpouSesi.length, pool.bunpou.length);
});
