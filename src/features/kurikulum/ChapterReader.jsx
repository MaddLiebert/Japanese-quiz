import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useParams, useNavigate } from "react-router-dom";
import { EraPaper } from "../../components/EraPaper";
import { useLanguage } from "../../context/LanguageContext";
import curriculum from "../../data/curriculum.json";
import { getBunpouNote } from "./bunpouNote";
import { targetPatterns, chapterPatterns } from "./targetPatterns";
import grammarData from "../../data/grammar.json";
import chapterMeanings from "../../data/curriculumMeanings.json";
import { goBackOr } from "../profile/backNav";
import { nextChapterOf } from "./chapterNav";

// map grammar.json sekali saja, dipakai semua tab untuk mencari pola target
const GRAMMAR_BY_ID = new Map(grammarData.map((g) => [g.id, g]));
import { JapaneseText, MultiHighlight, KotobaFurigana } from "./JapaneseText";

// Halaman materi satu bab MNN — tab 文型 / 例文 / 会話 (+ Video kalau ada).
//
// Kenapa tab, bukan tiga halaman: pemain biasanya baca 文型 dulu, lalu 会話,
// kadang balik lagi. Kalau tiap bagian jadi halaman sendiri, dia harus bolak-balik
// lewat menu. Satu halaman + tab = tetap di tempat.
//
// Kenapa Video kondisional: `video.youtubeId` null artinya belum ada video.
// Menampilkan tombol mati lebih buruk daripada tidak menampilkan tombol sama sekali.

const TABS = [
  { key: "bunpou", label: "文型", sub: "Pola", sub_en: "Patterns" },
  { key: "reibun", label: "例文", sub: "Contoh", sub_en: "Examples" },
  { key: "kaiwa", label: "会話", sub: "Percakapan", sub_en: "Conversation" },
  { key: "kotoba", label: "語彙", sub: "Kosakata", sub_en: "Vocabulary" },
];

export default function ChapterReader() {
  const { chapter: chapterParam } = useParams();
  const navigate = useNavigate();
  const { language } = useLanguage();

  const chapterNo = Number(chapterParam);
  const chapter = curriculum.chapters.find((c) => c.chapter === chapterNo);

  const [tab, setTab] = useState("bunpou");

  // Pindah bab lewat tombol "lanjut" = tetap halaman yang sama tapi isi bab
  // berganti. Karena tidak ada remount, posisi scroll harus dikembalikan ke
  // atas — kalau tidak, pemain mendarat di tengah bab baru (kebingungan).
  useEffect(() => {
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "auto" });
  }, [chapterNo]);

  if (!chapter) {
    return (
      <div className="relative max-w-4xl mx-auto px-4 sm:px-8 py-16 min-h-screen">
        <EraPaper />
        <div className="relative z-10 text-center">
          <p className="text-2xl font-serif font-black text-sumi mb-4">
            {language === "id" ? "Bab tidak ditemukan" : "Chapter not found"}
          </p>
          <button
            onClick={() => navigate("/learn", { replace: true })}
            className="text-[10px] uppercase tracking-[0.3em] font-bold text-shu underline"
          >
            ← {language === "id" ? "Kembali" : "Back"}
          </button>
        </div>
      </div>
    );
  }

  const hasVideo = Boolean(chapter.video?.youtubeId);
  const tabs = hasVideo
    ? [...TABS, { key: "video", label: "📺", sub: "Video" }]
    : TABS;

  const activeTab = tabs.some((t) => t.key === tab) ? tab : "bunpou";

  return (
    <div className="relative max-w-4xl mx-auto px-4 sm:px-8 py-8 sm:py-14 min-h-screen">
      <EraPaper />

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <header className="relative z-10 mb-8">
        <button
          onClick={() => goBackOr(navigate, "/learn")}
          className="text-[10px] uppercase tracking-[0.3em] font-bold text-sumi/60 hover:text-shu transition-colors flex items-center gap-2 mb-4 group"
        >
          <span className="group-hover:-translate-x-1 transition-transform">←</span>
          {language === "id" ? "Kembali ke Kurikulum" : "Back to Curriculum"}
        </button>

        <div className="flex items-start gap-4 flex-wrap">
          <div className="shrink-0 border-[3px] border-sumi bg-sumi text-kinari-light px-4 py-2 shadow-[4px_4px_0_0_rgba(var(--shu-val),0.35)]">
            <div className="text-[8px] font-black uppercase tracking-[0.25em] opacity-60 leading-none mb-1">
              {language === "id" ? "Bab" : "Chapter"}
            </div>
            <div className="text-3xl font-serif font-black leading-none">{chapter.chapter}</div>
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="text-2xl sm:text-4xl font-serif font-black text-sumi leading-tight break-words">
              {chapter.title}
            </h1>
            <p className="text-sm text-sumi/60 font-medium mt-1">
              {language === "id" ? chapter.title_id : chapter.title_en}
            </p>
          </div>
        </div>
      </header>

      {/* ── Tab bar ──────────────────────────────────────────────────────── */}
      <div className="relative z-10 flex gap-2 mb-6 overflow-x-auto pb-1 -mx-1 px-1">
        {tabs.map((t) => {
          const isActive = activeTab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`shrink-0 border-[3px] px-3 sm:px-4 py-2 transition-all ${
                isActive
                  ? "bg-sumi text-kinari-light border-sumi shadow-[3px_3px_0_0_rgba(var(--shu-val),0.4)]"
                  : "bg-kinari text-sumi/60 border-sumi/25 hover:border-sumi/60 hover:text-sumi"
              }`}
            >
              <div className="font-serif font-black text-base sm:text-lg leading-none">{t.label}</div>
              <div className="text-[8px] font-bold uppercase tracking-[0.2em] mt-1 opacity-70">
                {language === "id" ? t.sub : t.sub_en}
              </div>
            </button>
          );
        })}
      </div>

      {/* ── Isi tab ──────────────────────────────────────────────────────── */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="relative z-10"
      >
        {activeTab === "bunpou" && <BunpouTab chapter={chapter} language={language} />}
        {activeTab === "reibun" && <ReibunTab chapter={chapter} language={language} />}
        {activeTab === "kaiwa" && <KaiwaTab chapter={chapter} language={language} />}
        {activeTab === "kotoba" && <KotobaTab chapter={chapter} language={language} />}
        {activeTab === "video" && <VideoTab chapter={chapter} language={language} />}
      </motion.div>

      {/* ── CTA latihan ──────────────────────────────────────────────────── */}
      <div className="relative z-10 mt-10 pt-6 border-t-[3px] border-sumi/15 flex flex-wrap gap-3">
        <button
          onClick={() => navigate(`/practice?chapter=${chapter.chapter}`)}
          className="border-[3px] border-sumi bg-ai text-kinari-light font-bold uppercase tracking-widest text-[10px] px-6 py-3 shadow-[4px_4px_0_0_rgba(var(--sumi-val),1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_rgba(var(--sumi-val),1)] transition-all"
        >
          {language === "id" ? "Latihan Bab Ini →" : "Practice This Chapter →"}
        </button>
        {chapter.mondaiIds?.length > 0 && (
          <button
            onClick={() => navigate("/mondai")}
            className="border-[3px] border-sumi bg-kinari text-sumi font-bold uppercase tracking-widest text-[10px] px-6 py-3 shadow-[4px_4px_0_0_rgba(var(--sumi-val),1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_rgba(var(--sumi-val),1)] transition-all"
          >
            {language === "id"
              ? `Soal Dengar (${chapter.mondaiIds.length})`
              : `Listening (${chapter.mondaiIds.length})`}
          </button>
        )}
      </div>

      {/* ── Lanjut bab ───────────────────────────────────────────────────── */}
      {/* Tombol ini SENGAJA di bawah (setelah semua tab), karena dipakai setelah
          selesai membaca satu bab. Bab terakhir tidak dapat tombol — tidak ada
          yang bisa dilanjutkan; ganti jadi ajakan kembali ke daftar bab. */}
      <ChapterNextNav chapter={chapter} language={language} navigate={navigate} />
    </div>
  );
}

function ChapterNextNav({ chapter, language, navigate }) {
  const isId = language === "id";
  const next = nextChapterOf(curriculum.chapters, chapter.chapter);

  if (!next) {
    return (
      <div className="relative z-10 mt-6 flex flex-wrap items-center gap-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-sumi/45">
          {isId
            ? `Bab ${chapter.chapter} — bab terakhir kurikulum`
            : `Chapter ${chapter.chapter} — last chapter of the curriculum`}
        </p>
        <button
          onClick={() => navigate("/learn")}
          className="border-[3px] border-sumi bg-kinari text-sumi font-bold uppercase tracking-widest text-[10px] px-5 py-2.5 shadow-[4px_4px_0_0_rgba(var(--sumi-val),1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_rgba(var(--sumi-val),1)] transition-all"
        >
          ← {isId ? "Daftar Bab" : "All Chapters"}
        </button>
      </div>
    );
  }

  return (
    <div className="relative z-10 mt-6">
      <button
        onClick={() => navigate(`/kurikulum/${next.chapter}`)}
        className="group w-full border-[3px] border-sumi bg-sumi text-kinari-light text-left px-5 py-4 shadow-[5px_5px_0_0_rgba(var(--shu-val),0.45)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0_0_rgba(var(--shu-val),0.45)] transition-all flex items-center justify-between gap-4"
      >
        <div className="min-w-0">
          <div className="text-[8px] font-black uppercase tracking-[0.3em] opacity-60 leading-none mb-1.5">
            {isId ? "Lanjut ke bab selanjutnya" : "Next chapter"}
          </div>
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-kinari-light/70">
              {isId ? "Bab" : "Chapter"} {next.chapter}
            </span>
            <span className="font-serif font-black text-lg sm:text-xl leading-tight break-words">
              {next.title}
            </span>
          </div>
          <div className="text-[11px] text-kinari-light/60 font-medium mt-0.5">
            {isId ? next.title_id : next.title_en}
          </div>
        </div>
        <span className="shrink-0 text-2xl font-black group-hover:translate-x-1 transition-transform" aria-hidden="true">
          →
        </span>
      </button>
    </div>
  );
}

// ── 文型 ────────────────────────────────────────────────────────────────────
// Ditampilkan sebagai penjelasan, bukan cuma kalimat buku: tiap pola dapat
// "rumus" + kenapa begitu + contoh pemakaian. Pola yang sama dipakai beberapa
// 文型 (mis. は di bab 1 nomor 1–3) → penjelasannya cukup muncul SEKALI.
//
// Dikelompokkan per POLARITAS (肯定 positif / 否定 negatif) karena buku MNN
// menulis 文型 sebagai daftar biasa — bentuk negatif tercampur dengan positif
// dan tidak kelihatan mana yang negatif. Bab yang bukunya memang tidak punya
// bentuk negatif (3, 7, 11, 16, 24) tidak mendapat blok 否定 sama sekali.
function BunpouTab({ chapter, language }) {
  const isId = language === "id";

  const positif = chapter.bunpou.filter((b) => b.polarity !== "negatif");
  const negatif = chapter.bunpou.filter((b) => b.polarity === "negatif");
  const adaTurunan = negatif.some((b) => b.source === "reibun");

  return (
    <div className="flex flex-col gap-4">
      <SectionLabel>
        {negatif.length && positif.length
          ? isId
            ? `${positif.length} pola positif · ${negatif.length} pola negatif`
            : `${positif.length} positive · ${negatif.length} negative`
          : negatif.length
            ? isId
              ? `${negatif.length} pola kalimat negatif bab ini`
              : `${negatif.length} negative sentence patterns`
            : isId
              ? `${positif.length} pola kalimat bab ini`
              : `${positif.length} sentence patterns`}
      </SectionLabel>

      {positif.length > 0 && (
        <section className="flex flex-col gap-3">
          <PolarityHeader tone="positif" count={positif.length} isId={isId} />
          {groupByNote(positif).map((g) => (
            <BunpouGroup key={g.key} g={g} tone="positif" isId={isId} />
          ))}
        </section>
      )}

      {negatif.length > 0 && (
        <section className="flex flex-col gap-3">
          <PolarityHeader tone="negatif" count={negatif.length} isId={isId} />
          {groupByNote(negatif).map((g) => (
            <BunpouGroup key={g.key} g={g} tone="negatif" isId={isId} />
          ))}
        </section>
      )}

      {adaTurunan && (
        <p className="text-[10px] text-sumi/40">
          {isId
            ? "Pola bertanda 例文 diambil dari contoh kalimat bab ini — bukan 文型 buku."
            : "Patterns tagged 例文 come from this chapter's example sentences — not the textbook 文型."}
        </p>
      )}

      {chapter.grammarIds?.length > 0 && (
        <p className="text-[10px] text-sumi/40">
          {isId
            ? `${chapter.grammarIds.length} pola punya soal latihan — tekan "Latihan Bab Ini" di bawah.`
            : `${chapter.grammarIds.length} patterns have practice questions.`}
        </p>
      )}
    </div>
  );
}

// Kelompokkan 文型 per penjelasan supaya blok yang sama tidak diulang.
function groupByNote(items) {
  const groups = [];
  for (const b of items) {
    const note = getBunpouNote(b.note);
    const key = note?.id || `raw-${b.no}`;
    let g = groups.find((x) => x.key === key);
    if (!g) {
      g = { key, note, items: [] };
      groups.push(g);
    }
    g.items.push(b);
  }
  return groups;
}

// Kepala kelompok 肯定 / 否定. Warna: 肯定 = ai (navy), 否定 = shu (merah).
function PolarityHeader({ tone, count, isId }) {
  const neg = tone === "negatif";
  return (
    <div
      className={`flex items-center gap-3 border-[3px] border-sumi px-4 py-2.5 shadow-[4px_4px_0_0_rgba(var(--sumi-val),0.9)] ${
        neg ? "bg-shu text-kinari-light" : "bg-ai text-kinari-light"
      }`}
    >
      <div className="min-w-0">
        <div className="font-serif font-black text-base leading-none">
          {neg ? "否定" : "肯定"}
          <span className="text-[9px] font-black uppercase tracking-[0.3em] align-middle ml-2 opacity-80">
            {neg ? (isId ? "Negatif" : "Negative") : isId ? "Positif" : "Positive"}
          </span>
        </div>
        <div className="text-[8px] font-bold uppercase tracking-[0.2em] mt-1 opacity-70">
          {neg
            ? isId
              ? "Bentuk penyangkalan"
              : "Negative form"
            : isId
              ? "Bentuk pernyataan"
              : "Affirmative form"}
        </div>
      </div>
      <span className="ml-auto shrink-0 text-[9px] font-black uppercase tracking-[0.2em] opacity-80">
        {count} {isId ? "pola" : "patterns"}
      </span>
    </div>
  );
}

function BunpouGroup({ g, tone, isId }) {
  const neg = tone === "negatif";
  const semuaReibun = g.items.every((b) => b.source === "reibun");

  return (
    <div className="bg-kinari border-[3px] border-sumi shadow-[4px_4px_0_0_rgba(var(--sumi-val),0.9)] overflow-hidden">
      {/* Kalimat asli dari buku — ini yang dipakai di JLPT */}
      <div className="p-4 sm:p-5 border-b-[2px] border-sumi/10 bg-kinari-light">
        <div className="text-[8px] font-black uppercase tracking-[0.3em] text-sumi/35 mb-2">
          {semuaReibun
            ? isId
              ? "Pola dari 例文 bab ini"
              : "Pattern from this chapter's examples"
            : isId
              ? "Pola dari buku"
              : "Textbook pattern"}
        </div>
        <div className="flex flex-col gap-2">
          {g.items.map((b) => (
            <div key={`${b.no}-${b.text}`} className="flex gap-3">
              <span
                className={`shrink-0 w-5 h-5 border-[2px] font-black text-[10px] flex items-center justify-center mt-0.5 ${
                  neg ? "border-shu bg-shu text-kinari-light" : "border-shu text-shu"
                }`}
              >
                {b.no}
              </span>
              {b.source === "reibun" && (
                <span className="shrink-0 self-start mt-0.5 text-[8px] font-black uppercase tracking-[0.1em] text-ai/60 border-[1.5px] border-ai/30 px-1.5 py-0.5 whitespace-nowrap">
                  例文 {b.ref}
                </span>
              )}
              <p className="font-serif text-[14px] sm:text-base text-sumi leading-loose break-words">
                <MultiHighlight text={b.text} patterns={targetPatterns(b.note, { grammarById: GRAMMAR_BY_ID })} />
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Penjelasan */}
      {g.note ? (
        <div className="p-4 sm:p-5">
          {g.note.pola && (
            <div className="mb-3 inline-flex items-center gap-2 border-[2px] border-ai/30 bg-ai/[0.06] px-3 py-1.5">
              <span className="text-[8px] font-black uppercase tracking-[0.25em] text-ai/70">
                {isId ? "Rumus" : "Formula"}
              </span>
              <span className="font-serif text-[13px] sm:text-sm font-bold text-ai">
                {isId ? g.note.pola : g.note.pola_en || g.note.pola}
              </span>
            </div>
          )}

          <p className="text-[13px] sm:text-[14px] text-sumi/85 leading-relaxed">
            {isId ? g.note.desc : g.note.desc_en}
          </p>

          {g.note.ex?.length > 0 && (
            <div className="mt-4 space-y-2.5">
              <div className="text-[8px] font-black uppercase tracking-[0.3em] text-sumi/35">
                {isId ? "Contoh" : "Examples"}
              </div>
              {g.note.ex.map((e, i) => (
                <div key={i} className="border-l-[3px] border-ai/40 pl-3">
                  <p className="font-serif text-[13px] sm:text-sm text-sumi leading-snug break-words">
                    {e.w}
                  </p>
                  {e.k && (
                    <p className="text-[10px] text-sumi/45 italic break-words">{e.k}</p>
                  )}
                  <p className="text-[11px] sm:text-[12px] text-sumi/70 mt-0.5">
                    {isId ? e.m : e.m_en}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="p-4 text-[11px] text-sumi/45">
          {isId
            ? "Penjelasan pola ini belum ditulis."
            : "Explanation for this pattern is not written yet."}
        </div>
      )}
    </div>
  );
}

// ── 例文 ────────────────────────────────────────────────────────────────────
function ReibunTab({ chapter, language }) {
  const patterns = chapterPatterns(chapter, { grammarById: GRAMMAR_BY_ID });
  const meanings = chapterMeanings[String(chapter.chapter)]?.reibun || [];

  return (
    <div className="flex flex-col gap-3">
      <SectionLabel>
        {language === "id"
          ? `Contoh pemakaian — pola bab ini digarisbawahi`
          : `Example sentences — this chapter's patterns underlined`}
      </SectionLabel>

      {chapter.reibun.map((r, idx) => {
        const m = meanings[idx];
        const casual = language === "id" ? m?.m_id : m?.m_en;
        return (
          <div
            key={r.no}
            className="bg-kinari-light border-l-[4px] border-ai pl-4 pr-3 py-3"
          >
            <div className="flex gap-3">
              <span className="shrink-0 text-[10px] font-black text-ai/50 mt-1">{r.no}</span>
              <div className="min-w-0 flex-1">
                <p className="font-serif text-[14px] sm:text-base text-sumi leading-loose break-words whitespace-pre-wrap">
                  <MultiHighlight text={r.text} patterns={patterns} />
                </p>
                {casual && (
                  <p className="text-[11px] sm:text-[12px] text-sumi/55 mt-1 italic break-words">
                    {casual}
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── 会話 ────────────────────────────────────────────────────────────────────
function KaiwaTab({ chapter, language }) {
  const { title, cd, lines } = chapter.conversation;
  const patterns = chapterPatterns(chapter, { grammarById: GRAMMAR_BY_ID });
  const meanings = chapterMeanings[String(chapter.chapter)]?.kaiwa || [];

  return (
    <div>
      <div className="mb-4 flex items-end justify-between gap-3 flex-wrap">
        <div>
          <div className="text-[9px] font-black uppercase tracking-[0.3em] text-sumi/40 mb-1">
            {language === "id" ? "Percakapan" : "Conversation"}
          </div>
          <h2 className="text-xl sm:text-2xl font-serif font-black text-sumi break-words">
            <MultiHighlight text={title} patterns={patterns} />
          </h2>
        </div>
        {cd && (
          <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-sumi/40 border-[2px] border-sumi/20 px-2 py-1">
            CD {cd}
          </span>
        )}
      </div>

      <div className="bg-kinari border-[3px] border-sumi shadow-[4px_4px_0_0_rgba(var(--sumi-val),0.9)] divide-y-[2px] divide-sumi/10">
        {lines.map((l, i) => {
          const m = meanings[i];
          const casual = language === "id" ? m?.m_id : m?.m_en;
          return (
            <div key={i} className="p-3 sm:p-4 flex gap-3">
              <div className="shrink-0 min-w-[4.5rem] sm:min-w-[6rem]">
                <span className="text-[10px] sm:text-[11px] font-black text-shu tracking-wide">
                  {l.speaker}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-serif text-[14px] sm:text-[15px] text-sumi leading-loose break-words">
                  <MultiHighlight text={l.text} patterns={patterns} />
                </p>
                {casual && (
                  <p className="text-[11px] sm:text-[12px] text-sumi/55 mt-0.5 italic break-words">
                    {casual}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[10px] text-sumi/40 mt-3">
        {language === "id"
          ? "Audio percakapan belum tersedia — baca dulu, nanti menyusul."
          : "Conversation audio not available yet."}
      </p>
    </div>
  );
}

// ── 語彙 ────────────────────────────────────────────────────────────────────
function KotobaTab({ chapter, language }) {
  const isId = language === "id";
  return (
    <div>
      <SectionLabel>
        {isId
          ? `${chapter.kotoba.length} kata bab ini`
          : `${chapter.kotoba.length} words`}
      </SectionLabel>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {chapter.kotoba.map((w, i) => (
          <div
            key={`${w.w}-${i}`}
            className="bg-kinari-light border-[2px] border-sumi/15 px-3 py-2 hover:border-sumi/40 transition-colors"
          >
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="font-serif text-base sm:text-lg font-bold text-sumi break-words">
                <KotobaFurigana k={w.k} w={w.w} />
              </span>
              {w.k && (
                <span className="text-[11px] text-sumi/50 break-words">{w.w}</span>
              )}
            </div>
            <p className="text-[11px] text-sumi/70 mt-0.5">{isId ? w.m : w.en}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Video ───────────────────────────────────────────────────────────────────
function VideoTab({ chapter, language }) {
  const { youtubeId, title } = chapter.video;

  return (
    <div>
      <SectionLabel>{title || (language === "id" ? "Video bab ini" : "Chapter video")}</SectionLabel>
      <div className="relative w-full border-[3px] border-sumi shadow-[6px_6px_0_0_rgba(var(--sumi-val),1)] bg-sumi">
        <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
          <iframe
            className="absolute inset-0 w-full h-full"
            src={`https://www.youtube.com/embed/${youtubeId}`}
            title={title || `Bab ${chapter.chapter}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
}

function SectionLabel({ children }) {
  return (
    <div className="text-[9px] font-black uppercase tracking-[0.3em] text-sumi/40 mb-3">
      {children}
    </div>
  );
}
