import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { useParams, useNavigate } from "react-router-dom";
import { EraPaper } from "../../components/EraPaper";
import { useLanguage } from "../../context/LanguageContext";
import { useItemProgress, useUserStats } from "../progress/ProgressContext";
import { useEffectLayer } from "../effects/EffectContext";
import { goBackOr } from "../profile/backNav";
import { nextChapterOf } from "./chapterNav";
import { buildChapterQuizPool, pickChapterQuiz, KIND_LABEL } from "./chapterQuiz";
import { getChapterQuizContext } from "./chapterQuizData";
import { JapaneseText, KotobaFurigana } from "./JapaneseText";
import curriculum from "../../data/curriculum.json";
import grammarData from "../../data/grammar.json";

// Halaman kuis satu bab MNN — /kurikulum/:chapter/quiz.
//
// Kenapa halaman sendiri, bukan /practice?chapter=N:
// halaman Practice tidak membaca query `chapter`, jadi tombol "Latihan Bab Ini"
// dulu mendarat di halaman atur kuis (bukan kuis). Dan kuis kurikulum di sana
// cuma menarik `chapter.grammarIds` — bab 2 dapat 1 soal, bab 3/20/22/25 dapat
// 0 soal, dan 文型/例文/会話/語彙 yang baru dibaca tidak pernah diuji.
//
// Halaman ini memakai bank soal `chapterQuiz.js` yang disusun dari MATERI bab
// itu sendiri, jadi selesai baca satu bab → langsung kuis yang menguji bab itu.

const GRAMMAR_IDS = new Set(grammarData.map((g) => g.id));
const XP_PER_CORRECT = 15;   // sama dengan MondaiQuiz

export default function ChapterQuiz() {
  const { chapter: chapterParam } = useParams();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { recordAnswer } = useItemProgress();
  const { addXp, completeQuiz } = useUserStats();
  const { triggerEffect, resetEffectStreak, clearAnswerFx, endQuizSession } = useEffectLayer();

  const chapterNo = Number(chapterParam);
  const chapter = curriculum.chapters.find((c) => c.chapter === chapterNo);
  const next = chapter ? nextChapterOf(curriculum.chapters, chapter.chapter) : null;

  // Sesi dibuat sekali per bab. `seed` dipakai tombol "Ulangi" untuk mengacak
  // lagi tanpa meninggalkan halaman.
  const [seed, setSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [results, setResults] = useState([]);   // { kind, correct }
  const [finished, setFinished] = useState(false);

  // Rute yang sama dipakai semua bab (/kurikulum/:chapter/quiz), jadi React
  // TIDAK me-remount komponen saat nomor bab berganti — mis. setelah selesai
  // kuis bab 2 lalu klik "Lanjut Bab 3": URL jadi /kurikulum/3/quiz tapi
  // state lama (finished=true, results bab 2) masih terbawa → layar "Hasil
  // Kuis" bab 2 muncul di bawah judul bab 3. Reset state begitu bab berubah.
  // Pola "adjust state during render" (disetujui React docs) supaya frame
  // pertama bab baru sudah bersih — useEffect akan bocor satu frame hasil lama.
  const [sessionChapter, setSessionChapter] = useState(chapterNo);
  if (sessionChapter !== chapterNo) {
    setSessionChapter(chapterNo);
    setSeed(0);
    setIndex(0);
    setPicked(null);
    setAnswered(false);
    setResults([]);
    setFinished(false);
  }

  const questions = useMemo(() => {
    if (!chapter) return [];
    const ctx = getChapterQuizContext(chapter.chapter);
    if (!ctx) return [];
    const pool = buildChapterQuizPool(chapter, ctx);
    return pickChapterQuiz(pool);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterNo, seed]);

  useEffect(() => {
    resetEffectStreak();
  }, [resetEffectStreak, seed]);

  useEffect(() => () => endQuizSession(), [endQuizSession]);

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

  const isId = language === "id";

  // ── Selesai: layar hasil ────────────────────────────────────────────────
  if (finished) {
    return (
      <QuizResult
        chapter={chapter}
        next={next}
        results={results}
        language={language}
        onRetry={() => {
          setSeed((s) => s + 1);
          setIndex(0);
          setPicked(null);
          setAnswered(false);
          setResults([]);
          setFinished(false);
        }}
        onBackToChapter={() => navigate(`/kurikulum/${chapter.chapter}`)}
        onNext={() => next && navigate(`/kurikulum/${next.chapter}/quiz`)}
      />
    );
  }

  if (!questions.length) {
    return (
      <div className="relative max-w-4xl mx-auto px-4 sm:px-8 py-16 min-h-screen">
        <EraPaper />
        <div className="relative z-10 text-center">
          <p className="text-xl font-serif font-black text-sumi mb-4">
            {isId ? "Soal bab ini belum tersedia." : "Questions for this chapter are not ready."}
          </p>
          <button
            onClick={() => navigate(`/kurikulum/${chapter.chapter}`)}
            className="text-[10px] uppercase tracking-[0.3em] font-bold text-shu underline"
          >
            ← {isId ? "Kembali ke bab" : "Back to chapter"}
          </button>
        </div>
      </div>
    );
  }

  const q = questions[index];
  const total = questions.length;
  const isCorrect = answered && picked === q.correctId;

  // Id item untuk progres SRS: 語彙 pakai id kartu Learn (`mnn_c<bab>_<i>`),
  // 文型 pakai id grammar.json kalau ada. 例文/会話 = soal pemahaman, tidak
  // dicatat ke SRS (tidak ada kartu yang cocok untuk diulang).
  const srsId = (() => {
    if (q.kind === "kotoba") return q.id;
    if (q.kind === "bunpou") {
      const noteId = String(q.correctId || "").replace(/^g:/, "");
      return GRAMMAR_IDS.has(noteId) ? noteId : null;
    }
    return null;
  })();

  const choose = (optionId) => {
    if (answered) return;
    const ok = optionId === q.correctId;
    setPicked(optionId);
    setAnswered(true);
    setResults((r) => [...r, { kind: q.kind, correct: ok }]);

    if (srsId) recordAnswer(srsId, ok, XP_PER_CORRECT);
    else if (ok) addXp(XP_PER_CORRECT);

    triggerEffect(ok ? "correct" : "wrong");
  };

  const advance = () => {
    clearAnswerFx();
    if (index + 1 >= total) {
      const correctCount = results.filter((r) => r.correct).length;
      const wrongCount = total - correctCount;
      const isWin = correctCount >= Math.ceil(total / 2);
      completeQuiz(isWin, "medium", chapter.chapter, wrongCount, total);
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    setPicked(null);
    setAnswered(false);
  };

  const kind = KIND_LABEL[q.kind] || KIND_LABEL.kotoba;
  const promptLabel =
    q.kind === "bunpou"
      ? isId ? "Pola apa yang dipakai kalimat ini?" : "Which pattern does this sentence use?"
      : q.kind === "kotoba"
        ? isId ? "Apa arti kata ini?" : "What does this word mean?"
        : isId ? "Apa arti kalimat ini?" : "What does this sentence mean?";

  return (
    <div data-quiz-shell className="relative max-w-4xl mx-auto px-4 sm:px-8 py-10 sm:py-16 min-h-screen flex flex-col">
      <EraPaper />

      <button
        onClick={() => goBackOr(navigate, `/kurikulum/${chapter.chapter}`)}
        className="text-[10px] uppercase tracking-[0.3em] font-bold text-sumi/60 hover:text-shu transition-colors flex items-center gap-2 mb-6 group relative z-20 w-fit"
      >
        <span className="group-hover:-translate-x-1 transition-transform">←</span>
        {isId ? "Kembali ke Bab" : "Back to Chapter"}
      </button>

      <header className="flex justify-between items-end mb-6 border-b-[4px] border-sumi pb-4 relative z-10 gap-3 flex-wrap">
        <div>
          <div className="text-[9px] font-black uppercase tracking-[0.3em] text-shu mb-1">
            {isId ? "Kuis Bab" : "Chapter Quiz"} {chapter.chapter}
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-black text-sumi leading-tight break-words">
            {chapter.title}
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs sm:text-sm uppercase tracking-[0.25em] font-bold text-sumi/60">
            {isId ? "Soal" : "Question"}{" "}
            <span className="text-ai text-lg sm:text-xl">{index + 1}</span> {isId ? "dari" : "of"} {total}
          </span>
          <span className="text-xs font-bold tracking-widest uppercase text-sumi/40">
            {isId ? "Skor" : "Score"}:{" "}
            <span className="text-ai">{results.filter((r) => r.correct).length}</span>
          </span>
        </div>
      </header>

      {/* progress */}
      <div className="w-full h-1.5 bg-sumi/10 mb-6 relative z-10">
        <div
          className="h-full bg-ai transition-all duration-300"
          style={{ width: `${(index / total) * 100}%` }}
        />
      </div>

      {/* kartu soal */}
      <motion.div
        key={q.id}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="relative z-10 bg-kinari border-[4px] border-sumi shadow-[8px_8px_0_0_rgba(var(--sumi-val),0.9)] p-5 sm:p-8"
      >
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <span className="text-[8px] font-black uppercase tracking-[0.3em] text-kinari-light bg-sumi px-2 py-1">
            {kind.jp} · {isId ? kind.id : kind.en}
          </span>
          {q.speaker && (
            <span className="text-[10px] font-black text-shu">{q.speaker}</span>
          )}
          <span className="ml-auto text-[9px] font-bold uppercase tracking-[0.25em] text-sumi/40">
            {promptLabel}
          </span>
        </div>

        {/* teks soal */}
        {q.kind === "kotoba" ? (
          <div className="text-center py-4">
            <p className="text-5xl sm:text-7xl font-serif font-black text-sumi leading-tight break-words">
              {q.word?.k ? <KotobaFurigana k={q.word.k} w={q.word.w} /> : q.prompt}
            </p>
          </div>
        ) : (
          <p className="font-serif text-xl sm:text-3xl text-sumi leading-loose break-words text-center py-2">
            {q.kind === "bunpou" && q.highlight ? (
              <JapaneseText text={q.prompt} highlight={q.highlight} />
            ) : (
              <JapaneseText text={q.prompt} />
            )}
          </p>
        )}
      </motion.div>

      {/* opsi */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mt-5 relative z-10">
        {q.options.map((o) => {
          const chosen = picked === o.id;
          const right = o.id === q.correctId;
          const showRight = answered && right;
          const showWrong = answered && chosen && !right;
          let cls = "bg-kinari border-[3px] border-sumi text-sumi shadow-[5px_5px_0_0_rgba(var(--sumi-val),0.9)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0_0_rgba(var(--sumi-val),0.9)] transition-all";
          if (showRight) cls = "bg-matcha border-[3px] border-matcha text-kinari-light shadow-none";
          else if (showWrong) cls = "bg-shu border-[3px] border-shu text-kinari-light shadow-none";
          else if (answered) cls = "bg-kinari border-[3px] border-sumi/20 text-sumi/40 opacity-60";

          const text = isId ? o.text : o.textEn;
          return (
            <button
              key={o.id}
              onClick={() => choose(o.id)}
              disabled={answered}
              data-option-id={o.id}
              data-correct={right || undefined}
              className={`text-left px-4 py-3 sm:py-4 font-bold leading-snug break-words ${cls} ${
                q.kind === "bunpou" ? "font-serif text-[15px] sm:text-base" : "text-sm sm:text-base"
              }`}
            >
              {text}
            </button>
          );
        })}
      </div>

      {/* umpan balik + penjelasan */}
      {answered && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 mt-5"
        >
          <div
            className={`w-full py-3 px-4 text-center font-bold text-sm uppercase tracking-widest border-[3px] ${
              isCorrect ? "bg-matcha/10 border-matcha text-matcha" : "bg-shu/10 border-shu text-shu"
            }`}
          >
            {isCorrect
              ? isId ? "✓ Benar!" : "✓ Correct!"
              : isId ? "✗ Salah — jawaban benar ditandai hijau" : "✗ Wrong — the correct answer is highlighted"}
          </div>

          <div className="mt-3 bg-kinari border-[3px] border-sumi/20 p-4 sm:p-5">
            {q.kind === "bunpou" ? (
              <>
                <div className="text-[9px] font-black uppercase tracking-[0.3em] text-sumi/40 mb-2">
                  {isId ? "Pola" : "Pattern"}
                </div>
                <p className="font-serif text-base sm:text-lg font-bold text-ai mb-2">
                  {isId ? q.explain.pola : q.explain.pola_en || q.explain.pola}
                </p>
                <p className="text-[13px] text-sumi/80 leading-relaxed">
                  {isId ? q.explain.desc : q.explain.desc_en || q.explain.desc}
                </p>
                {q.explain.ex && (
                  <div className="mt-3 border-l-[3px] border-ai/40 pl-3">
                    <p className="font-serif text-[13px] sm:text-sm text-sumi">
                      <JapaneseText text={q.explain.ex.w} />
                    </p>
                    <p className="text-[11px] text-sumi/60 mt-0.5">
                      {isId ? q.explain.ex.m : q.explain.ex.m_en || q.explain.ex.m}
                    </p>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="text-[9px] font-black uppercase tracking-[0.3em] text-sumi/40 mb-2">
                  {isId ? "Arti" : "Meaning"}
                </div>
                <p className="font-serif text-base sm:text-lg font-bold text-sumi">
                  {isId ? q.explain.meaningId : q.explain.meaningEn}
                </p>
              </>
            )}
          </div>

          <button
            onClick={advance}
            className="w-full mt-4 py-4 sm:py-5 bg-sumi text-kinari-light font-black uppercase tracking-[0.2em] text-sm sm:text-base border-[3px] border-sumi shadow-[6px_6px_0_0_rgba(var(--shu-val),0.35)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_0_rgba(var(--shu-val),0.35)] transition-all"
          >
            {index + 1 >= total
              ? isId ? "Lihat Hasil →" : "See Results →"
              : isId ? "Soal Berikutnya →" : "Next Question →"}
          </button>
        </motion.div>
      )}
    </div>
  );
}

// ── Layar hasil ────────────────────────────────────────────────────────────
function QuizResult({ chapter, next, results, language, onRetry, onBackToChapter, onNext }) {
  const isId = language === "id";
  const total = results.length;
  const correct = results.filter((r) => r.correct).length;
  const pct = total ? Math.round((correct / total) * 100) : 0;

  const perKind = ["bunpou", "reibun", "kaiwa", "kotoba"].map((k) => {
    const list = results.filter((r) => r.kind === k);
    return {
      kind: k,
      label: KIND_LABEL[k],
      total: list.length,
      correct: list.filter((r) => r.correct).length,
    };
  }).filter((x) => x.total > 0);

  return (
    <div className="relative max-w-4xl mx-auto px-4 sm:px-8 py-10 sm:py-16 min-h-screen flex flex-col">
      <EraPaper />
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center">
        <div className="text-[9px] font-black uppercase tracking-[0.3em] text-shu mb-2">
          {isId ? "Kuis Bab" : "Chapter Quiz"} {chapter.chapter}
        </div>
        <h1 className="text-3xl sm:text-5xl font-serif font-black text-sumi mb-8 text-center">
          {isId ? "Hasil Kuis" : "Quiz Result"}
        </h1>

        <div className="w-full max-w-md bg-kinari border-[4px] border-sumi shadow-[8px_8px_0_0_rgba(var(--sumi-val),0.9)] p-6 sm:p-8 mb-6">
          <div className="text-center mb-6">
            <div className="text-6xl sm:text-7xl font-serif font-black text-ai leading-none">{pct}%</div>
            <div className="text-sm font-bold uppercase tracking-[0.25em] text-sumi/60 mt-3">
              {isId ? "Benar" : "Correct"} {correct} / {total}
            </div>
          </div>

          <div className="border-t-[2px] border-sumi/10 pt-4 space-y-2">
            {perKind.map((x) => (
              <div key={x.kind} className="flex items-center justify-between text-[12px] sm:text-sm">
                <span className="font-bold text-sumi">
                  {x.label.jp} <span className="text-sumi/50 font-medium">{isId ? x.label.id : x.label.en}</span>
                </span>
                <span className={`font-black ${x.correct === x.total ? "text-matcha" : "text-sumi/70"}`}>
                  {x.correct}/{x.total}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="w-full max-w-md flex flex-col gap-3">
          <button
            onClick={onRetry}
            className="w-full py-4 border-[3px] border-sumi bg-kinari text-sumi font-black uppercase tracking-[0.2em] text-xs sm:text-sm shadow-[5px_5px_0_0_rgba(var(--sumi-val),0.9)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0_0_rgba(var(--sumi-val),0.9)] transition-all"
          >
            {isId ? "Ulangi Kuis" : "Retry Quiz"}
          </button>
          <button
            onClick={onBackToChapter}
            className="w-full py-4 border-[3px] border-sumi bg-kinari text-sumi font-black uppercase tracking-[0.2em] text-xs sm:text-sm shadow-[5px_5px_0_0_rgba(var(--sumi-val),0.9)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0_0_rgba(var(--sumi-val),0.9)] transition-all"
          >
            {isId ? "← Baca Ulang Bab" : "← Read Chapter Again"}
          </button>
          {next && (
            <button
              onClick={onNext}
              className="w-full py-4 border-[3px] border-sumi bg-sumi text-kinari-light font-black uppercase tracking-[0.2em] text-xs sm:text-sm shadow-[5px_5px_0_0_rgba(var(--shu-val),0.4)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0_0_rgba(var(--shu-val),0.4)] transition-all"
            >
              {isId ? `Lanjut Bab ${next.chapter} →` : `Continue to Chapter ${next.chapter} →`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
