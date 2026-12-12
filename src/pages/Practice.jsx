import { Glyph } from "../components/icons/Glyph";
import { EraPaper } from "../components/EraPaper";
import { Furigana } from "../components/Furigana";
import { useState, useEffect, useMemo, useRef } from "react";
import { motion } from "motion/react";
import { useNavigate } from "react-router-dom";
import { Volume2 } from "lucide-react";
import { playDramaticAudio } from "../utils/audio";
import { useLanguage } from "../context/LanguageContext";
import hiraganaData from "../data/hiragana.json";
import katakanaData from "../data/katakana.json";
import kotobaData from "../data/kotoba.json";
import grammarData from "../data/grammar.json";
import kanjiData from "../data/kanji.json";
import curriculumData from "../data/curriculum.json";
import { useQuizSession } from "../features/quiz/useQuizSession";
import { KOTOBA_READING_MODE, decorateKotobaItems } from "../features/quiz/kotobaReading";
import kotobaKanjiData from "../data/kotobaKanji.json";
import { Button } from "../components/ui/Button";
import { categoryTranslations } from "../utils/translations";
import { KanaTypeToggle } from "../components/KanaTypeToggle";
import { KanaQuiz } from "../features/quiz/KanaQuiz";
import { NotesPanel } from "../features/learn/NotesPanel";
import { useScrambleSession } from "../features/scramble/useScrambleSession";
import { ScrambleBoard } from "../features/scramble/ScrambleBoard";
import { useEffectLayer } from "../features/effects/EffectContext";
import { HinaResultSticker } from "../features/effects/HinaResultSticker";
import { yujiBurnedIds, YUJI_FINISHER_XP_MULT } from "../features/effects/yujiFx";
import { markYujiPicked } from "../features/effects/yujiHit";
import { TOJI_SKIP_DELAY_MS } from "../features/effects/tojiFx";
import { goBackOr } from "../features/profile/backNav";

function QuizResult({ score, totalQuestions, wrongAnswers, onPlayAgain, onGoHome }) {
  const { language } = useLanguage();

  const percentage = (score / totalQuestions) * 100;
  let grade = 'C';
  if (percentage === 100) grade = 'S';
  else if (percentage >= 80) grade = 'A';
  else if (percentage >= 60) grade = 'B';

  // Daftar salah ikut ditulis dengan kanji + furigana (konsisten dengan kartu soal).
  const allData = decorateKotobaItems(
    [...hiraganaData, ...katakanaData, ...kotobaData, ...grammarData, ...kanjiData],
    kotobaKanjiData,
  );
  const wrongItems = wrongAnswers.map(id => allData.find(item => item.id === id)).filter(Boolean);

  return (
    <div className="relative max-w-4xl mx-auto px-4 sm:px-8 py-12 sm:py-20 min-h-screen flex flex-col items-center justify-center">
      <EraPaper />
      <h2 className="text-4xl sm:text-5xl font-serif text-sumi mb-12 font-black tracking-tight">
        {language === 'id' ? 'Hasil Kuis' : 'Quiz Results'}
      </h2>

      <div className="relative mb-12">
        {/* Stiker Hina — muncul kalau pack Hina Chono aktif */}
        <HinaResultSticker
          score={score}
          total={totalQuestions}
          className="absolute bottom-0 -right-20 sm:-right-28 z-10"
        />
        <motion.div
          initial={{ scale: 2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1, rotate: -5 }}
          transition={{ type: "spring", stiffness: 200, damping: 10, delay: 0.2 }}
          className="w-48 h-48 sm:w-56 sm:h-56 rounded-full border-[8px] border-shu text-shu flex flex-col items-center justify-center bg-kinari-light shadow-sm relative overflow-hidden"
        >
          <div className="absolute inset-0 border-[3px] border-shu opacity-60 m-2 rounded-full pointer-events-none"></div>
          <span className="text-sm sm:text-base font-bold tracking-[0.3em] uppercase mb-2 mt-4">
            {language === 'id' ? 'Nilai' : 'Grade'}
          </span>
          <span className="text-8xl sm:text-9xl font-serif font-black leading-none">{grade}</span>
        </motion.div>
      </div>

      <div className="text-2xl sm:text-3xl font-serif text-sumi mb-12 font-bold tracking-widest border-b-[4px] border-sumi pb-4">
        {language === 'id' ? 'Benar' : 'Correct'}: <span className="text-ai">{score}</span> / {totalQuestions}
      </div>

      {wrongItems.length > 0 && (
        <div className="w-full max-w-lg bg-kinari p-8 sm:p-10 border-[4px] border-sumi shadow-[8px_8px_0_0_#1a1a1a] mb-16 relative">
          <div className="absolute top-0 right-0 w-24 h-24 bg-[radial-gradient(circle,currentColor_2px,transparent_2px)] bg-[length:8px_8px] text-sumi/10 opacity-50 pointer-events-none"></div>
          <h3 className="text-sm uppercase tracking-[0.3em] font-bold text-sumi/60 mb-6 border-b-[2px] border-sumi/20 pb-2 relative z-10">
            {language === 'id' ? 'Perlu Latihan Lagi' : 'Needs Review'}
          </h3>
          <div className="flex flex-wrap gap-4 relative z-10">
            {wrongItems.map((item, idx) => (
              <div key={idx} className="flex items-baseline gap-2 bg-kinari-light px-4 py-2 border-[3px] border-sumi/10">
                <span className={`font-serif text-shu font-black ${item.type === 'grammar' ? 'text-lg' : 'text-3xl'}`}>
                  {item.furigana ? <Furigana text={item.furigana} /> : item.char}
                </span>
                <span className="text-xs text-sumi/60 font-bold uppercase tracking-widest">
                  {item.type === 'grammar' ? item.answer : item.type === 'kotoba' ? item.meaning : item.romaji}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-6 w-full max-w-lg">
        <Button
          onClick={onPlayAgain}
          className="flex-1 !bg-kinari !text-sumi border-[4px] border-sumi uppercase tracking-[0.2em] font-bold shadow-[6px_6px_0_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_0_#1a1a1a] transition-all rounded-none py-4"
        >
          {language === 'id' ? 'Main Lagi' : 'Play Again'}
        </Button>
        <Button
          onClick={onGoHome}
          className="flex-1 !bg-sumi !text-kinari-light border-[4px] border-sumi uppercase tracking-[0.2em] font-bold shadow-[6px_6px_0_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_0_#1a1a1a] transition-all rounded-none hover:bg-sumi/90 py-4"
        >
          {language === 'id' ? 'Kembali ke Beranda' : 'Back to Home'}
        </Button>
      </div>
    </div>
  );
}

export function Practice() {
  const [selectedRows, setSelectedRows] = useState([]);
  const [difficulty, setDifficulty] = useState('Medium');
  const [quizStarted, setQuizStarted] = useState(false);
  const [scrambleStarted, setScrambleStarted] = useState(false);
  const [scrambleCount, setScrambleCount] = useState(10);
  const [activeKanaType, setActiveKanaType] = useState('hiragana');
  const [activeKanaSubtype, setActiveKanaSubtype] = useState('all');
  const navigate = useNavigate();
  const timerRef = useRef(null);

  const { language } = useLanguage();
  const { triggerEffect, resetEffectStreak, clearAnswerFx, endQuizSession, domainOn, finisherOn, sukunaHitsumeCutIds, sukunaHitsumeForId, sukunaSkillCutIds, sukunaSkillForId, setSukunaQuizOptions, megumiAdaptCutIds, megumiAdaptForId, megumiSwordCutIds, megumiSwordForId, setMegumiQuizOptions, nobaraCutIds, nobaraCutForId, setNobaraQuizOptions, nanamiRubbleCutIds, nanamiRubbleForId, setNanamiQuizOptions, tojiStateOn, tojiAmmo, tojiKillCutIds, tojiKillForId, setTojiQuizOptions, yutaCopyFreezes, yutaCutIds, yutaCutForId, setYutaQuizOptions } = useEffectLayer();

  // Keluar paksa (browser back / navigasi / route change) → efek Gojo ikut padam.
  // Tanpa ini, bola/GIF/domain nyangkut di halaman berikutnya.
  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    endQuizSession();
  }, [endQuizSession]);

  const getTranslatedRow = (row) => {
    return (language === 'id' && categoryTranslations[row]) ? categoryTranslations[row] : row;
  };

  const activeData = activeKanaType === 'hiragana'
    ? hiraganaData
    : activeKanaType === 'katakana'
      ? katakanaData
      : activeKanaType === 'kanji'
        ? kanjiData
        : activeKanaType === 'grammar'
          ? grammarData
          : kotobaData;


  const filteredData = activeData.filter(item => {
    if (activeKanaType !== 'hiragana' && activeKanaType !== 'katakana') return true;
    if (activeKanaSubtype === 'all') return true;
    return item.type === activeKanaSubtype;
  });
  const {
    initializeQuiz,
    currentQuestion,
    options,
    answerQuestion,
    selectAnswer,
    advanceQuestion,
    answeredId,
    isAnswered,
    isCurrentAnswerCorrect,
    isFinished,
    score,
    totalQuestions,
    wrongAnswers,
    currentIndex,
    timeLeft
  } = useQuizSession({ frozen: domainOn || yutaCopyFreezes });   // Gojo/domain copy = waktu BEKU

  const scramble = useScrambleSession();

  // Soal berganti → efek jawaban (GIF + teks) padam seketika. Tanpa ini GIF
  // ber-hold 2–4,6s tetap menutupi soal berikutnya ("lama buat ke next quiz").
  useEffect(() => { clearAnswerFx(); }, [currentIndex, clearAnswerFx]);

  // 開 (finisher Yuji) → 2 opsi salah soal ini disembunyikan (50/50).
  // options stabil per soal → recompute hanya saat soal berganti / finisher berubah.
  const burnedIds = useMemo(
    () => (finisherOn && currentQuestion ? yujiBurnedIds(options, currentQuestion.id) : []),
    [finisherOn, currentQuestion?.id, options],
  );

  // 必中 Sukuna: SATU tebasan membabat SEMUA opsi salah soal aktif (sisakan
  // jawaban benar), berulang tiap soal baru selama domain hidup. Cut set
  // dihitung provider (EffectContext) dari registrasi opsi soal ini.
  // GUARD `forId`: potongan hanya berlaku kalau milik soal AKTIF — kalau id
  // opsi kebetulan sama antar soal, potongan soal lama tidak bocor ke sini.
  const sukunaCutIds = useMemo(
    () => ((sukunaHitsumeForId === currentQuestion?.id) ? sukunaHitsumeCutIds : []),
    [sukunaHitsumeForId, currentQuestion?.id, sukunaHitsumeCutIds],
  );

  // Skill quiz Sukuna (streak 30 & 50): daftarkan opsi + jawaban benar soal aktif
  // ke provider. Provider memotong opsi salah (龍鱗・反発 1 opsi / 世界を断つ斬撃
  // semua opsi) untuk soal berikutnya → hasilnya lewat sukunaSkillCutIds.
  useEffect(() => {
    if (!currentQuestion) return;
    setSukunaQuizOptions(options, currentQuestion.id);
  }, [currentQuestion?.id, options, setSukunaQuizOptions]);

  // Gabung: 必中 (domain) + potongan skill quiz — dua-duanya menonaktifkan opsi.
  // Keduanya di-guard `forId` → hanya berlaku untuk soal yang sedang aktif.
  const sukunaSkillCutIdsNow = useMemo(
    () => ((sukunaSkillForId === currentQuestion?.id) ? sukunaSkillCutIds : []),
    [sukunaSkillForId, currentQuestion?.id, sukunaSkillCutIds],
  );
  const sukunaCutAll = useMemo(
    () => [...new Set([...sukunaCutIds, ...sukunaSkillCutIdsNow])],
    [sukunaCutIds, sukunaSkillCutIdsNow],
  );

  // ── Megumi 適応 / 八握剣: potongan opsi (guard forId pola Sukuna) ──────────
  // 適応 → 1 opsi salah dihapus; 八握剣 (roda penuh) → SEMUA opsi salah terpotong.
  // Registrasi opsi + jawaban benar soal aktif (dipakai provider untuk memotong).
  useEffect(() => {
    if (!currentQuestion) return;
    setMegumiQuizOptions(options, currentQuestion.id);
  }, [currentQuestion?.id, options, setMegumiQuizOptions]);

  const megumiAdaptCutIdsNow = useMemo(
    () => ((megumiAdaptForId === currentQuestion?.id) ? megumiAdaptCutIds : []),
    [megumiAdaptForId, currentQuestion?.id, megumiAdaptCutIds],
  );
  const megumiSwordCutIdsNow = useMemo(
    () => ((megumiSwordForId === currentQuestion?.id) ? megumiSwordCutIds : []),
    [megumiSwordForId, currentQuestion?.id, megumiSwordCutIds],
  );
  const megumiCutAll = useMemo(
    () => [...new Set([...megumiAdaptCutIdsNow, ...megumiSwordCutIdsNow])],
    [megumiAdaptCutIdsNow, megumiSwordCutIdsNow],
  );

  // ── Nobara 全弾爆発: potongan opsi (guard forId pola Megumi) ───────────────
  // Ultimate one-shot → potongan hanya untuk SOAL AKTIF saat cast.
  useEffect(() => {
    if (!currentQuestion) return;
    setNobaraQuizOptions(options, currentQuestion.id);
  }, [currentQuestion?.id, options, setNobaraQuizOptions]);

  const nobaraCutIdsNow = useMemo(
    () => ((nobaraCutForId === currentQuestion?.id) ? nobaraCutIds : []),
    [nobaraCutForId, currentQuestion?.id, nobaraCutIds],
  );

  // ── Nanami 瓦落瓦落・連鎖: potongan opsi (guard forId pola Nobara) ─────────
  // Puing menghancurkan opsi salah selama state lembur → potongan untuk soal
  // aktif saja (soal baru → puing dihitung ulang oleh provider).
  useEffect(() => {
    if (!currentQuestion) return;
    setNanamiQuizOptions(options, currentQuestion.id);
  }, [currentQuestion?.id, options, setNanamiQuizOptions]);

  const nanamiCutIdsNow = useMemo(
    () => ((nanamiRubbleForId === currentQuestion?.id) ? nanamiRubbleCutIds : []),
    [nanamiRubbleForId, currentQuestion?.id, nanamiRubbleCutIds],
  );

  // ── Toji 武器庫・一撃離脱: opsi soal aktif + skip soal dibunuh ──────────────
  // Registrasi opsi + jawaban benar soal aktif → provider memakainya saat salah
  // selama state 全開: SELURUH opsi soal itu tertebas (術師殺し) → soal di-skip.
  useEffect(() => {
    if (!currentQuestion) return;
    setTojiQuizOptions(options, currentQuestion.id);
  }, [currentQuestion?.id, options, setTojiQuizOptions]);

  const tojiKillIdsNow = useMemo(
    () => ((tojiKillForId === currentQuestion?.id) ? tojiKillCutIds : []),
    [tojiKillForId, currentQuestion?.id, tojiKillCutIds],
  );

  // Soal dibunuh → tebasan terbaca dulu (TOJI_SKIP_DELAY_MS), baru lompat.
  // Guard isAnswered: kalau timeout Hard keburu memproses soal ini, jangan
  // double-advance (timeout sudah menjadwalkan advance-nya sendiri).
  const isAnsweredMirrorRef = useRef(false);
  useEffect(() => { isAnsweredMirrorRef.current = isAnswered; }, [isAnswered]);
  useEffect(() => {
    if (!tojiKillForId || tojiKillForId !== currentQuestion?.id) return undefined;
    if (tojiKillCutIds.length === 0) return undefined;
    const t = setTimeout(() => {
      if (isAnsweredMirrorRef.current) return;
      advanceQuestion();
    }, TOJI_SKIP_DELAY_MS);
    return () => clearTimeout(t);
  }, [tojiKillForId, tojiKillCutIds.length, currentQuestion?.id, advanceQuestion]);

  // ── Yuta 模倣: registrasi opsi + potongan (freeze/sukuna/nobara/ekonomi) ─────
  useEffect(() => {
    if (!currentQuestion) return;
    setYutaQuizOptions(options, currentQuestion.id);
  }, [currentQuestion?.id, options, setYutaQuizOptions]);

  const yutaCutIdsNow = useMemo(
    () => ((yutaCutForId === currentQuestion?.id) ? yutaCutIds : []),
    [yutaCutForId, currentQuestion?.id, yutaCutIds],
  );

  // Kana mode: auto-advance after 800ms (legacy)
  const handleKanaOptionClick = (option, e) => {
    if (isAnswered) return;
    if (burnedIds.includes(option.id)) return;   // opsi dibakar 開 → tidak bisa dipilih
    if (sukunaCutAll.includes(option.id)) return; // terbelah 必中 / dipotong skill quiz → tidak bisa dipilih
    if (megumiCutAll.includes(option.id)) return; // diadaptasi 適応 / dipotong 八握剣 → tidak bisa dipilih
    if (nobaraCutIdsNow.includes(option.id)) return; // diledakkan 全弾爆発 → tidak bisa dipilih
    if (nanamiCutIdsNow.includes(option.id)) return; // dihancurkan puing 瓦落瓦落 → tidak bisa dipilih
    if (tojiKillIdsNow.includes(option.id)) return; // tertebas 術師殺し → soal dibunuh, tidak bisa dipilih
    if (yutaCutIdsNow.includes(option.id)) return; // terpotong oleh copy Yuta → tidak bisa dipilih
    markYujiPicked(e?.currentTarget);            // efek "kena nonjok" di tombol

    const correct = option.id === currentQuestion.id;

    // ── Toji 武器庫・一撃離脱: salah selama state 全開 + amunisi → soal DIBUNUH.
    // Bayar 1 amunisi; soal di-skip (TOJI_SKIP_DELAY_MS) TANPA XP/reveal —
    // bukan salah biasa (streak aman). Provider memutuskan & memotong opsi.
    if (!correct && tojiStateOn && tojiAmmo > 0) {
      triggerEffect('wrong');
      return;
    }

    if (correct) {
      triggerEffect('correct');
    } else {
      triggerEffect('wrong');
    }

    answerQuestion(option.id, { xpMultiplier: finisherOn ? YUJI_FINISHER_XP_MULT : 1 });
  };

  // Kotoba / Grammar mode: click selects, Next button advances
  const handleKotobaOptionClick = (option, e) => {
    if (isAnswered) return;
    if (burnedIds.includes(option.id)) return;   // opsi dibakar 開 → tidak bisa dipilih
    if (sukunaCutAll.includes(option.id)) return; // terbelah 必中 / dipotong skill quiz → tidak bisa dipilih
    if (megumiCutAll.includes(option.id)) return; // diadaptasi 適応 / dipotong 八握剣 → tidak bisa dipilih
    if (nobaraCutIdsNow.includes(option.id)) return; // diledakkan 全弾爆発 → tidak bisa dipilih
    if (nanamiCutIdsNow.includes(option.id)) return; // dihancurkan puing 瓦落瓦落 → tidak bisa dipilih
    if (tojiKillIdsNow.includes(option.id)) return; // tertebas 術師殺し → soal dibunuh, tidak bisa dipilih
    if (yutaCutIdsNow.includes(option.id)) return; // terpotong oleh copy Yuta → tidak bisa dipilih
    markYujiPicked(e?.currentTarget);            // efek "kena nonjok" di tombol
    const correct = option.id === currentQuestion.id;

    // ── Toji 武器庫・一撃離脱: salah selama state 全開 + amunisi → soal DIBUNUH.
    if (!correct && tojiStateOn && tojiAmmo > 0) {
      triggerEffect('wrong');
      return;
    }

    if (correct) {
      triggerEffect('correct');
    } else {
      triggerEffect('wrong');
    }
    selectAnswer(option.id, { xpMultiplier: finisherOn ? YUJI_FINISHER_XP_MULT : 1 });
  };

  const handleNext = () => {
    advanceQuestion();
  };

  // Kuis selesai → domain & bar 呪力 padam, layar skor bersih.
  useEffect(() => {
    if (isFinished) endQuizSession();
  }, [isFinished, endQuizSession]);

  // Keyboard navigation: 1-6 for option selection, Space/Enter to advance
  useEffect(() => {
    if (!quizStarted || isFinished || !currentQuestion) return;

    const handleKeyDown = (e) => {
      const target = e.target;
      const activeTag = document.activeElement?.tagName;
      if (
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag) ||
        (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) ||
        target?.isContentEditable
      ) {
        return;
      }

      if (!isAnswered && e.key >= '1' && e.key <= '6') {
        const index = parseInt(e.key, 10) - 1;
        if (index >= 0 && index < options.length) {
          e.preventDefault();
          const targetOption = options[index];
          const isKotobaOrKanji = currentQuestion.type === 'kotoba' || currentQuestion.type === 'kanji';
          if (isKotobaOrKanji) {
            handleKotobaOptionClick(targetOption);
          } else {
            handleKanaOptionClick(targetOption);
          }
        }
      }

      if (isAnswered && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    quizStarted,
    isFinished,
    currentQuestion,
    isAnswered,
    options,
    handleKanaOptionClick,
    handleKotobaOptionClick,
  ]);

  const allRows = (activeKanaType === 'kotoba' || activeKanaType === 'grammar' || activeKanaType === 'kanji')
      ? [...new Set(filteredData.map(item => item.category))]
      : [...new Set(filteredData.map(item => item.row))];
    const difficulties = ['Easy', 'Medium', 'Hard'];

    const handleKanaTypeChange = (type) => {
      setActiveKanaType(type);
      setSelectedRows([]); // reset selection when switching type
      setActiveKanaSubtype('all');
    };

    const toggleRow = (row) => {
      setSelectedRows(prev =>
        prev.includes(row)
          ? prev.filter(r => r !== row)
          : [...prev, row]
      );
    };

    const handleStartQuiz = () => {
      if (selectedRows.length === 0) return;
      resetEffectStreak();
      initializeQuiz({ rows: selectedRows, difficulty, sourceData: activeData });
      setQuizStarted(true);
    };

    const handleStartScramble = () => {
      const categories = selectedRows.length > 0 ? selectedRows : null;
      const scrambleDiff = String(difficulty).toLowerCase(); // Easy→easy, Hard→hard
      const ok = scramble.startSession({
        language,
        categories,
        difficulty: scrambleDiff,
        count: scrambleCount,
      });
      if (ok) {
        endQuizSession();
        clearAnswerFx();
        resetEffectStreak();
        setScrambleStarted(true);
        setQuizStarted(false);
      }
    };

    const handleFullChallenge = () => {
    const allRowNames = (activeKanaType === 'kotoba' || activeKanaType === 'kanji' || activeKanaType === 'grammar')
      ? [...new Set(filteredData.map(item => item.category).filter(Boolean))]
      : [...new Set(filteredData.map(item => item.row).filter(Boolean))];
    if (allRowNames.length === 0) return;
    setSelectedRows(allRowNames);
    setDifficulty('Hard');
    resetEffectStreak();
    initializeQuiz({ rows: allRowNames, difficulty: 'Hard', sourceData: activeData });
    setQuizStarted(true);
  };

  // ── Susun Balok (grammar scramble): hasil → daftar soal sesi → ulang / beranda.
  const handleScrambleRestart = () => {
    scramble.startSession({ language, count: scrambleCount, difficulty });
  };
  if (scrambleStarted) {
    if (scramble.isFinished) {
      return (
        <QuizResult
          score={scramble.score}
          totalQuestions={scramble.totalQuestions}
          wrongAnswers={scramble.wrongIds}
          onPlayAgain={handleScrambleRestart}
          onGoHome={() => { setScrambleStarted(false); endQuizSession(); navigate('/'); }}
        />
      );
    }
    return (
      <ScrambleBoard
        question={scramble.currentQuestion}
        placed={scramble.placed}
        checked={scramble.checked}
        isCorrect={scramble.isCorrect}
        timeLeft={scramble.timeLeft}
        language={language}
        onPlace={scramble.placeBlock}
        onRemove={scramble.removeBlock}
        onClear={scramble.clearPlaced}
        onCheck={scramble.checkAnswer}
        onNext={scramble.nextQuestion}
        onBack={() => { endQuizSession(); setScrambleStarted(false); }}
        index={scramble.currentIndex}
        total={scramble.totalQuestions}
        score={scramble.score}
      />
    );
  }

  if (quizStarted) {
    if (isFinished) {
      return (
        <QuizResult
          score={score}
          totalQuestions={totalQuestions}
          wrongAnswers={wrongAnswers}
          onPlayAgain={() => { endQuizSession(); setQuizStarted(false); }}
          onGoHome={() => { endQuizSession(); navigate('/'); }}
        />
      );
    }

    if (currentQuestion) {
          const isKotobaMode = currentQuestion.type === 'kotoba';
          const isKanjiMode = currentQuestion.type === 'kanji';
          const isGrammarMode = currentQuestion.type === 'grammar';

      // ── Kanji Quiz UI ────────────────────────────────────────────────────────
      if (isKanjiMode) {
        return (
          <div data-quiz-shell className="relative max-w-4xl mx-auto px-4 sm:px-8 py-12 sm:py-20 min-h-screen flex flex-col">
            <EraPaper />
            <div className="absolute top-0 right-0 w-64 h-64 bg-seigaiha opacity-[0.03] pointer-events-none transform translate-x-1/4 -translate-y-1/4"></div>

            <button
              onClick={() => { endQuizSession(); setQuizStarted(false); }}
              className="text-[10px] uppercase tracking-[0.3em] font-bold text-sumi/60 hover:text-shu transition-colors flex items-center gap-2 mb-6 group relative z-20 w-fit"
            >
              <span className="group-hover:-translate-x-1 transition-transform">←</span> {language === 'id' ? 'Kembali' : 'Back'}
            </button>
            <header className="flex justify-between items-end mb-12 border-b-[4px] border-sumi pb-6 relative z-10">
              <div className="text-xs sm:text-sm uppercase tracking-[0.3em] font-bold text-sumi/60">
                {language === 'id' ? 'Soal' : 'Question'} <span className="text-ai text-lg sm:text-xl">{currentIndex + 1}</span> {language === 'id' ? 'dari' : 'of'} {totalQuestions}
              </div>
              <div className="flex items-center gap-4">
                {difficulty === 'Hard' && timeLeft !== null && (
                  <span className={`text-xs font-bold tracking-widest uppercase ${domainOn ? 'text-ai' : 'text-shu'}`}>
                    {domainOn && <Glyph name="snowflake" className="mr-1 text-ai" />}{language === 'id' ? 'Waktu' : 'Time'}: <span className="text-xl">{timeLeft}s</span>
                  </span>
                )}
                <span className="text-xs font-bold tracking-widest uppercase text-sumi/40">
                  {language === 'id' ? 'Skor' : 'Score'}: <span className="text-ai">{score}</span>
                </span>
              </div>
            </header>

            <div className="flex-1 flex flex-col items-center relative z-10">
              {/* Progress bar */}
              <div className="w-full max-w-lg mb-10 h-1.5 bg-sumi/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-ai transition-all duration-500"
                  style={{ width: `${(currentIndex / totalQuestions) * 100}%` }}
                />
              </div>

              {/* Kanji question card */}
              <motion.div
                key={currentQuestion.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                className="w-full max-w-lg mb-8"
              >
                <div className="bg-kinari border-[4px] border-sumi shadow-[8px_8px_0_0_#1a1a1a] p-8 sm:p-12 flex flex-col items-center gap-4 relative overflow-hidden">
                  <div className="absolute inset-0 bg-[radial-gradient(circle,currentColor_1.5px,transparent_1.5px)] bg-[length:14px_14px] text-sumi/[0.03] pointer-events-none"></div>
                  {/* TTS */}
                  {difficulty === 'Easy' && (
                    <button
                      onClick={(e) => { e.stopPropagation(); playDramaticAudio(currentQuestion.char); }}
                      className="w-9 h-9 rounded-full border-[3px] border-sumi text-sumi flex items-center justify-center bg-kinari-light/80 shadow-[2px_2px_0_0_#1a1a1a] hover:bg-sumi hover:text-kinari-light hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all self-end relative z-10"
                    >
                      <Volume2 size={18} />
                    </button>
                  )}

                  {/* Kanji character — extra large */}
                  <h2 className="text-6xl sm:text-8xl md:text-9xl lg:text-[10rem] font-serif font-black text-sumi leading-none select-none relative z-10 text-center break-words max-w-full">
                    {currentQuestion.char}
                  </h2>

                  {/* Prompt label */}
                  {!isAnswered && (
                    <p className="text-xs font-bold tracking-[0.25em] uppercase text-sumi/40 relative z-10">
                      {language === 'id' ? '↓ Pilih artinya' : '↓ Choose the meaning'}
                    </p>
                  )}

                  {/* Feedback reveal: onyomi + kunyomi + meaning */}
                  {isAnswered && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex flex-col items-center gap-3 border-t-[2px] border-sumi/10 pt-5 mt-2 relative z-10 w-full"
                    >
                      <div className="flex flex-wrap justify-center gap-3">
                        <div className="flex flex-col items-center px-4 py-2 border-[2px] border-sumi/20 bg-kinari-light">
                          <span className="text-[9px] font-black tracking-[0.3em] uppercase text-sumi/40 mb-1">
                            {language === 'id' ? 'On-yomi' : 'On-yomi'}
                          </span>
                          <span className="text-base font-bold text-sumi font-serif">
                            {currentQuestion.onyomi}
                          </span>
                        </div>
                        <div className="flex flex-col items-center px-4 py-2 border-[2px] border-ai/30 bg-kinari-light">
                          <span className="text-[9px] font-black tracking-[0.3em] uppercase text-ai/60 mb-1">
                            {language === 'id' ? 'Kun-yomi' : 'Kun-yomi'}
                          </span>
                          <span className="text-base font-bold text-ai font-serif">
                            {currentQuestion.kunyomi}
                          </span>
                        </div>
                      </div>
                      <span className="text-lg sm:text-xl font-serif font-bold text-sumi">
                        {currentQuestion.meaning}
                      </span>
                      {currentQuestion.meaning_id && (
                        <span className="text-sm text-sumi/60 font-medium">
                          {currentQuestion.meaning_id}
                        </span>
                      )}
                      <NotesPanel item={currentQuestion} language={language} className="mt-2" />
                    </motion.div>
                  )}
                </div>
              </motion.div>

              {/* Meaning choice options */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 w-full max-w-lg">
                {options.map((option) => {
                  const isThisClicked = answeredId === option.id;
                  const isThisCorrect = option.id === currentQuestion.id;
                  const isBurned = burnedIds.includes(option.id);
                  const isCut = sukunaCutAll.includes(option.id);
                  const isMegumiCut = megumiCutAll.includes(option.id);
                  const isNobaraCut = nobaraCutIdsNow.includes(option.id);
                  const isNanamiCut = nanamiCutIdsNow.includes(option.id);
                  const isTojiKill = tojiKillIdsNow.includes(option.id);
                  const isYutaCut = yutaCutIdsNow.includes(option.id);
                  const showGreen = isAnswered && isThisCorrect;
                  const showRed = isThisClicked && !isThisCorrect;

                  let btnClass = "border-[3px] border-sumi shadow-[5px_5px_0_0_#1a1a1a] transition-all p-4 sm:p-5 font-bold text-sumi flex flex-col items-center justify-center rounded-none text-sm sm:text-base leading-snug min-h-[70px] ";
                  if (!isAnswered) {
                    btnClass += "bg-kinari hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0_0_#1a1a1a] hover:bg-kinari-light cursor-pointer";
                  } else if (showGreen) {
                    btnClass += "!bg-matcha !text-white !border-matcha translate-x-[2px] translate-y-[2px] !shadow-[3px_3px_0_0_rgba(0,0,0,0.3)]";
                  } else if (showRed) {
                    btnClass += "!bg-shu !text-white !border-shu translate-x-[2px] translate-y-[2px] !shadow-[3px_3px_0_0_rgba(0,0,0,0.3)]";
                  } else {
                    btnClass += "bg-kinari opacity-40 cursor-not-allowed";
                  }
                  if (isBurned || isCut || isMegumiCut || isNobaraCut || isTojiKill || isYutaCut) btnClass += " pointer-events-none";

                  return (
                    <motion.button
                      key={option.id}
                      onClick={(e) => handleKotobaOptionClick(option, e)}
                      data-option-id={option.id}
                      data-correct={isThisCorrect || undefined}
                      data-burned={isBurned || undefined}
                      data-sukuna-cut={isCut || undefined}
                      data-megumi-cut={isMegumiCut || undefined}
                      data-nobara-cut={isNobaraCut || undefined}
                      data-nanami-cut={isNanamiCut || undefined}
                      data-toji-kill={isTojiKill || undefined}
                      data-yuta-cut={isYutaCut || undefined}
                      animate={
                        showGreen && isThisClicked ? { scale: [1, 1.04, 1] }
                          : showRed ? { x: [0, -8, 8, -8, 8, 0] }
                            : {}
                      }
                      transition={{ duration: 0.35 }}
                      className={btnClass}
                      disabled={isAnswered || isBurned || isCut || isMegumiCut || isNanamiCut || isTojiKill || isYutaCut}
                    >
                      <span className="text-center font-serif">
                        {(language === 'id' && option.meaning_id) ? option.meaning_id : option.meaning}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Next button */}
              {isAnswered && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="w-full max-w-lg mt-6"
                >
                  <div className={`w-full mb-4 py-3 text-center font-bold text-sm uppercase tracking-widest border-[3px] ${isCurrentAnswerCorrect
                    ? 'bg-matcha/10 border-matcha text-matcha'
                    : 'bg-shu/10 border-shu text-shu'
                    }`}>
                    {isCurrentAnswerCorrect
                      ? (language === 'id' ? '✓ Benar!' : '✓ Correct!')
                      : (language === 'id' ? '✗ Salah — lihat jawaban yang benar di atas' : '✗ Wrong — the correct answer is highlighted')
                    }
                  </div>
                  <Button
                    onClick={handleNext}
                    className="w-full !bg-sumi !text-kinari-light border-[4px] border-sumi uppercase tracking-[0.2em] font-black shadow-[6px_6px_0_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_0_#1a1a1a] transition-all rounded-none py-5 text-lg"
                  >
                    {currentIndex + 1 >= totalQuestions
                      ? (language === 'id' ? 'Lihat Hasil →' : 'See Results →')
                      : (language === 'id' ? 'Soal Berikutnya →' : 'Next Question →')
                    }
                  </Button>
                </motion.div>
              )}
            </div>
          </div>
        );
      }

      // ── Kotoba Quiz UI ───────────────────────────────────────────────────────
      if (isKotobaMode) {
        // Mode SULIT: kartu menampilkan KANJI, opsi berupa bacaan HIRAGANA.
        const isReadingMode = currentQuestion.quizMode === KOTOBA_READING_MODE;

        return (
          <div data-quiz-shell className="relative max-w-4xl mx-auto px-4 sm:px-8 py-12 sm:py-20 min-h-screen flex flex-col">
            <EraPaper />
            <div className="absolute top-0 right-0 w-64 h-64 bg-seigaiha opacity-[0.03] pointer-events-none transform translate-x-1/4 -translate-y-1/4"></div>

            <button
              onClick={() => { endQuizSession(); setQuizStarted(false); }}
              className="text-[10px] uppercase tracking-[0.3em] font-bold text-sumi/60 hover:text-shu transition-colors flex items-center gap-2 mb-6 group relative z-20 w-fit"
            >
              <span className="group-hover:-translate-x-1 transition-transform">←</span> {language === 'id' ? 'Kembali' : 'Back'}
            </button>
            <header className="flex justify-between items-end mb-12 border-b-[4px] border-sumi pb-6 relative z-10">
              <div className="text-xs sm:text-sm uppercase tracking-[0.3em] font-bold text-sumi/60">
                {language === 'id' ? 'Soal' : 'Question'} <span className="text-ai text-lg sm:text-xl">{currentIndex + 1}</span> {language === 'id' ? 'dari' : 'of'} {totalQuestions}
              </div>
              <div className="flex items-center gap-4">
                {difficulty === 'Hard' && timeLeft !== null && (
                  <span className={`text-xs font-bold tracking-widest uppercase ${domainOn ? 'text-ai' : 'text-shu'}`}>
                    {domainOn && <Glyph name="snowflake" className="mr-1 text-ai" />}{language === 'id' ? 'Waktu' : 'Time'}: <span className="text-xl">{timeLeft}s</span>
                  </span>
                )}
                <span className="text-xs font-bold tracking-widest uppercase text-sumi/40">
                  {language === 'id' ? 'Skor' : 'Score'}: <span className="text-ai">{score}</span>
                </span>
              </div>
            </header>

            <div className="flex-1 flex flex-col items-center relative z-10">
              {/* Progress bar */}
              <div className="w-full max-w-lg mb-10 h-1.5 bg-sumi/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-ai transition-all duration-500"
                  style={{ width: `${((currentIndex) / totalQuestions) * 100}%` }}
                />
              </div>

              {/* Question card */}
              <motion.div
                key={currentQuestion.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                className="w-full max-w-lg mb-8"
              >
                <div className="bg-kinari border-[4px] border-sumi shadow-[8px_8px_0_0_#1a1a1a] p-8 sm:p-12 flex flex-col items-center gap-4 relative overflow-hidden">
                  <div className="absolute inset-0 bg-[radial-gradient(circle,currentColor_1.5px,transparent_1.5px)] bg-[length:14px_14px] text-sumi/[0.03] pointer-events-none"></div>
                  {/* TTS button */}
                  {difficulty === 'Easy' && (
                    <button
                      onClick={(e) => { e.stopPropagation(); playDramaticAudio(currentQuestion.char); }}
                      className="w-9 h-9 rounded-full border-[3px] border-sumi text-sumi flex items-center justify-center bg-kinari-light/80 shadow-[2px_2px_0_0_#1a1a1a] hover:bg-sumi hover:text-kinari-light hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all self-end relative z-10"
                    >
                      <Volume2 size={18} />
                    </button>
                  )}

                  {/* Japanese character — kanji asli + furigana di atasnya.
                      Mode SULIT (kanji→hiragana) TIDAK boleh menampilkan furigana
                      sebelum dijawab: itu jawabannya. */}
                  <h2 className="text-5xl sm:text-7xl md:text-8xl lg:text-9xl font-serif font-black text-sumi leading-tight select-none relative z-10 text-center break-words max-w-full">
                    {!isReadingMode && currentQuestion.furigana ? (
                      <Furigana text={currentQuestion.furigana} />
                    ) : (
                      currentQuestion.char
                    )}
                  </h2>

                  {/* Prompt mode kanji → hiragana */}
                  {isReadingMode && !isAnswered && (
                    <p className="text-xs font-bold tracking-[0.25em] uppercase text-sumi/40 relative z-10">
                      {language === 'id' ? '↓ Pilih cara bacanya' : '↓ Choose the reading'}
                    </p>
                  )}

                  {/* Feedback reveal after answering */}
                  {isAnswered && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex flex-col items-center gap-1 border-t-[2px] border-sumi/10 pt-4 mt-2 relative z-10 w-full"
                    >
                      {isReadingMode && (
                        <span className="text-2xl sm:text-3xl font-serif font-black text-ai tracking-wide">
                          {currentQuestion.reading}
                        </span>
                      )}
                      <span className="text-base sm:text-lg font-bold tracking-widest text-sumi/50 uppercase">
                        {currentQuestion.romaji}
                      </span>
                      <span className="text-lg sm:text-xl font-serif font-bold text-sumi">
                        {currentQuestion.meaning}
                      </span>
                      {currentQuestion.meaning_id && (
                        <span className="text-sm text-sumi/60 font-medium">
                          {currentQuestion.meaning_id}
                        </span>
                      )}
                    </motion.div>
                  )}
                </div>
              </motion.div>

              {/* Answer options */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 w-full max-w-lg">
                {options.map((option) => {
                  const isThisClicked = answeredId === option.id;
                  const isThisCorrect = option.id === currentQuestion.id;
                  const isBurned = burnedIds.includes(option.id);
                  const isCut = sukunaCutAll.includes(option.id);
                  const isMegumiCut = megumiCutAll.includes(option.id);
                  const isNobaraCut = nobaraCutIdsNow.includes(option.id);
                  const isNanamiCut = nanamiCutIdsNow.includes(option.id);
                  const isTojiKill = tojiKillIdsNow.includes(option.id);
                  const isYutaCut = yutaCutIdsNow.includes(option.id);
                  const showGreen = isAnswered && isThisCorrect;
                  const showRed = isThisClicked && !isThisCorrect;

                  let btnClass = "border-[3px] border-sumi shadow-[5px_5px_0_0_#1a1a1a] transition-all p-4 sm:p-5 font-bold text-sumi flex flex-col items-center justify-center rounded-none text-sm sm:text-base leading-snug min-h-[70px] ";

                  if (!isAnswered) {
                    btnClass += "bg-kinari hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0_0_#1a1a1a] hover:bg-kinari-light cursor-pointer";
                  } else if (showGreen) {
                    btnClass += "!bg-matcha !text-white !border-matcha translate-x-[2px] translate-y-[2px] !shadow-[3px_3px_0_0_rgba(0,0,0,0.3)]";
                  } else if (showRed) {
                    btnClass += "!bg-shu !text-white !border-shu translate-x-[2px] translate-y-[2px] !shadow-[3px_3px_0_0_rgba(0,0,0,0.3)]";
                  } else {
                    btnClass += "bg-kinari opacity-40 cursor-not-allowed";
                  }
                  if (isBurned || isCut || isMegumiCut || isNobaraCut || isTojiKill || isYutaCut) btnClass += " pointer-events-none";

                  return (
                    <motion.button
                      key={option.id}
                      onClick={(e) => handleKotobaOptionClick(option, e)}
                      data-option-id={option.id}
                      data-correct={isThisCorrect || undefined}
                      data-burned={isBurned || undefined}
                      data-sukuna-cut={isCut || undefined}
                      data-megumi-cut={isMegumiCut || undefined}
                      data-nobara-cut={isNobaraCut || undefined}
                      data-nanami-cut={isNanamiCut || undefined}
                      data-toji-kill={isTojiKill || undefined}
                      data-yuta-cut={isYutaCut || undefined}
                      animate={
                        showGreen && isThisClicked ? { scale: [1, 1.04, 1] }
                          : showRed ? { x: [0, -8, 8, -8, 8, 0] }
                            : {}
                      }
                      transition={{ duration: 0.35 }}
                      className={btnClass}
                      disabled={isAnswered || isBurned || isCut || isMegumiCut || isNobaraCut || isNanamiCut || isTojiKill}
                    >
                      <span className="text-center font-serif">
                        {isReadingMode
                          ? option.reading
                          : ((language === 'id' && option.meaning_id) ? option.meaning_id : option.meaning)}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Next button - appears after answering */}
              {isAnswered && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="w-full max-w-lg mt-6"
                >
                  <div className={`w-full mb-4 py-3 text-center font-bold text-sm uppercase tracking-widest border-[3px] ${isCurrentAnswerCorrect
                    ? 'bg-matcha/10 border-matcha text-matcha'
                    : 'bg-shu/10 border-shu text-shu'
                    }`}>
                    {isCurrentAnswerCorrect
                      ? (language === 'id' ? '✓ Benar!' : '✓ Correct!')
                      : (language === 'id' ? '✗ Salah — lihat jawaban yang benar di atas' : '✗ Wrong — the correct answer is highlighted')
                    }
                  </div>
                  <Button
                    onClick={handleNext}
                    className="w-full !bg-sumi !text-kinari-light border-[4px] border-sumi uppercase tracking-[0.2em] font-black shadow-[6px_6px_0_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_0_#1a1a1a] transition-all rounded-none py-5 text-lg"
                  >
                    {currentIndex + 1 >= totalQuestions
                      ? (language === 'id' ? 'Lihat Hasil →' : 'See Results →')
                      : (language === 'id' ? 'Soal Berikutnya →' : 'Next Question →')
                    }
                  </Button>
                </motion.div>
              )}
            </div>
          </div>
        );
      }

      // ── Kana / Grammar Quiz UI ──────────────────────────────────────────────
      return (
        <KanaQuiz
          currentQuestion={currentQuestion}
          currentIndex={currentIndex}
          totalQuestions={totalQuestions}
          difficulty={difficulty}
          timeLeft={timeLeft}
          score={score}
          options={options}
          answeredId={answeredId}
          isAnswered={isAnswered}
          isCurrentAnswerCorrect={isCurrentAnswerCorrect}
          onOptionClick={handleKanaOptionClick}
          onBack={() => { endQuizSession(); setQuizStarted(false); }}
          isGrammarMode={isGrammarMode}
          frozen={domainOn || yutaCopyFreezes}
          burnedIds={burnedIds}
          sukunaCutIds={sukunaCutAll}
          megumiCutIds={megumiCutAll}
          nobaraCutIds={nobaraCutIdsNow}
          nanamiCutIds={nanamiCutIdsNow}
          tojiKillIds={tojiKillIdsNow}
          yutaCutIds={yutaCutIdsNow}
        />
      );
    }
  }

  return (
    <div className="relative max-w-4xl mx-auto px-4 sm:px-8 py-12 sm:py-20 min-h-screen">
      {/* Lembar kertas (washi) di BELAKANG konten — era Heian saja. Sama seperti
          panel Home, supaya teks/tab/tombol tidak "ngambang" di latar kosong.
          Dekoratif: aria-hidden. */}
      <EraPaper />
      <button
        onClick={() => goBackOr(navigate, "/")}
        className="text-[10px] uppercase tracking-[0.3em] font-bold text-sumi/60 hover:text-shu transition-colors flex items-center gap-2 mb-6 group relative z-20"
      >
        <span className="group-hover:-translate-x-1 transition-transform">←</span> {language === 'id' ? 'Kembali' : 'Back'}
      </button>
      <header className="mb-12 sm:mb-16 border-b-[4px] border-sumi pb-6 sm:pb-8 relative">
        <div className="absolute top-0 right-0 w-32 h-32 bg-asanoha opacity-10 pointer-events-none transform translate-x-1/4 -translate-y-1/4"></div>
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-serif font-black text-sumi tracking-tighter relative z-10">
          {language === 'id' ? 'Sesi' : 'Practice'} <span className="text-ai">{language === 'id' ? 'Latihan' : 'Session'}</span>
        </h1>
        <p className="text-xs font-bold tracking-[0.2em] sm:tracking-[0.3em] uppercase text-sumi/60 mt-3 sm:mt-4 relative z-10">
          {language === 'id' ? 'Atur pengaturan kuis kamu di sini' : 'Configure your quiz parameters'}
        </p>
      </header>

      <div className="space-y-16">
        {/* Kana Type Toggle */}
        <KanaTypeToggle active={activeKanaType} onChange={handleKanaTypeChange} />

        {/* Kana Subtype Filter */}
        {['hiragana', 'katakana'].includes(activeKanaType) && (
          <div className="flex gap-2 sm:gap-4 mb-8 overflow-x-auto no-scrollbar pb-2">
            {[
              { id: 'all', label: language === 'id' ? 'Semua' : 'All' },
              { id: 'seion', label: 'Seion (Basic)' },
              { id: 'dakuon', label: 'Dakuon (゛)' },
              { id: 'handakuon', label: 'Handakuon (゜)' },
              { id: 'yoon', label: 'Yoon (ゃゅょ)' },
              // v3.0: bunyi serapan hanya ada di katakana. Tidak dirender di
              // hiragana (bukan disabled) supaya tidak memancing tombol kosong.
              ...(activeKanaType === 'katakana'
                ? [{ id: 'modern', label: language === 'id' ? 'Modern (serapan)' : 'Modern (loanwords)' }]
                : [])
            ].map(type => (
              <button
                key={type.id}
                onClick={() => { setActiveKanaSubtype(type.id); setSelectedRows([]); }}
                className={`px-4 py-2 text-xs font-bold tracking-widest uppercase border-[2px] transition-colors whitespace-nowrap ${
                  activeKanaSubtype === type.id
                    ? 'bg-sumi text-kinari-light border-sumi'
                    : 'bg-kinari-light text-sumi/60 border-sumi/20 hover:border-sumi/50'
                }`}
              >
                {type.label}
              </button>
            ))}
          </div>
        )}

        {/* Row Selection / Kurikulum MNN Selection */}
        {activeKanaType === 'kurikulum' ? (
          <div className="flex flex-col gap-4 sm:gap-6">
            {curriculumData.chapters.map(chapter => (
              <motion.div
                key={chapter.chapter}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  // Soal dari grammar bab ini. Kalau bab belum punya padanan
                  // grammar.json (bab 3, 20, 22, 25), arahkan ke halaman baca
                  // supaya pemain tidak dapat kuis kosong.
                  if (!chapter.grammarIds?.length) {
                    navigate(`/kurikulum/${chapter.chapter}`);
                    return;
                  }
                  initializeQuiz({ itemIds: chapter.grammarIds, difficulty: difficulty || 'Medium' });
                  setQuizStarted(true);
                }}
                className="bg-kinari border-[3px] border-sumi shadow-[6px_6px_0_0_#1a1a1a] hover:shadow-[2px_2px_0_0_#1a1a1a] transition-all cursor-pointer p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between relative overflow-hidden group gap-4"
              >
                <div className="absolute inset-0 bg-seigaiha opacity-[0.03] group-hover:opacity-10 transition-opacity"></div>
                <div className="relative z-10 flex flex-col gap-2 min-w-0">
                  <div className="text-[10px] sm:text-xs font-bold tracking-[0.3em] uppercase text-shu bg-shu/10 px-3 py-1 w-fit border-[2px] border-shu/20">
                    {language === 'id' ? 'Bab' : 'Chapter'} {chapter.chapter}
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-serif font-black text-sumi break-words">
                    {chapter.title}
                  </h2>
                  <p className="text-sm font-medium text-sumi/70">
                    {chapter.title_id}
                  </p>
                </div>
                <div className="relative z-10 text-[10px] font-bold tracking-widest uppercase text-sumi/40 group-hover:text-ai transition-colors whitespace-nowrap text-left sm:text-right mt-4 sm:mt-0">
                  {chapter.grammarIds?.length
                    ? `${chapter.grammarIds.length} ${language === 'id' ? 'Soal Pola' : 'Pattern Q'}`
                    : (language === 'id' ? 'Baca dulu →' : 'Read first →')}
                  {' • '}
                  {chapter.kotoba.length} {language === 'id' ? 'Kata' : 'Words'}
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <>
            <section>
              <div className="flex items-center gap-4 mb-8">
                <h2 className="text-2xl font-serif font-bold text-sumi">
                  {language === 'id' ? 'Pilih Target' : `Target ${activeKanaType === 'kotoba' || activeKanaType === 'grammar' ? 'Categories' : 'Rows'}`}
                </h2>
                <div className="h-[2px] flex-1 bg-sumi/10"></div>
              </div>

              <div className="flex flex-wrap gap-4">
                {allRows.map(row => {
                  const isSelected = selectedRows.includes(row);
                  return (
                    <button
                      key={row}
                      onClick={() => toggleRow(row)}
                      className={`px-8 py-4 border-[3px] border-sumi font-bold text-sm tracking-widest uppercase transition-all shadow-[4px_4px_0_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_#1a1a1a] ${isSelected
                        ? 'bg-sumi text-kinari-light translate-x-[2px] translate-y-[2px] shadow-[2px_2px_0_0_#1a1a1a]'
                        : 'bg-kinari text-sumi hover:bg-kinari-light'
                        }`}
                    >
                      {getTranslatedRow(row)} {(activeKanaType === 'kotoba' || activeKanaType === 'grammar' || activeKanaType === 'kanji') ? '' : (language === 'id' ? 'Baris' : 'Row')}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Difficulty Selection */}
            <section>
              <div className="flex items-center gap-4 mb-8">
                <h2 className="text-2xl font-serif font-bold text-sumi">
                  {language === 'id' ? 'Tingkat Kesulitan' : 'Difficulty'}
                </h2>
                <div className="h-[2px] flex-1 bg-sumi/10"></div>
              </div>
              <div className="flex flex-col sm:flex-row gap-4">
                {difficulties.map(diff => {
                  const isSelected = difficulty === diff;
                  return (
                    <button
                      key={diff}
                      onClick={() => setDifficulty(diff)}
                      className={`flex-1 py-4 border-[3px] border-sumi font-bold text-sm tracking-widest uppercase transition-all shadow-[4px_4px_0_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_#1a1a1a] ${isSelected
                        ? 'bg-ai text-kinari-light translate-x-[2px] translate-y-[2px] shadow-[2px_2px_0_0_#1a1a1a]'
                        : 'bg-kinari text-sumi hover:bg-kinari-light'
                        }`}
                    >
                      {language === 'id'
                        ? (diff === 'Easy' ? 'Gampang' : diff === 'Medium' ? 'Lumayan' : 'Susah')
                        : diff
                      }
                    </button>
                  );
                })}
              </div>

              {/* Penjelasan mode SULIT kotoba: kanji → hiragana */}
              {activeKanaType === 'kotoba' && difficulty === 'Hard' && (
                <div className="mt-4 p-4 sm:p-5 border-[3px] border-sumi/20 bg-kinari-light relative z-10">
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] text-shu mb-2">
                    漢字 → ひらがな
                  </p>
                  <p className="text-sm font-medium text-sumi/70 leading-relaxed">
                    {language === 'id'
                      ? 'Kata tampil dalam KANJI (食べる) dan jawabannya HIRAGANA (たべる) — sekalian hafal kanji kotoba-nya. Kata tanpa kanji umum (コーヒー, ドア) dilewati. Waktu 7 detik per soal.'
                      : 'Words appear in KANJI (食べる) and answers are HIRAGANA (たべる) — you learn the kanji while reviewing vocabulary. Words with no common kanji (コーヒー, ドア) are skipped. 7 seconds per question.'}
                  </p>
                </div>
              )}
            </section>

            {/* Start Button */}
            <div className="pt-8">
              <Button
                onClick={handleStartQuiz}
                disabled={selectedRows.length === 0}
                className={`w-full py-6 sm:py-8 text-xl sm:text-2xl tracking-[0.3em] font-black uppercase border-[4px] border-sumi rounded-none shadow-[8px_8px_0_0_#1a1a1a] transition-all ${selectedRows.length === 0
                  ? '!bg-kinari !text-sumi/30 cursor-not-allowed !shadow-none !border-sumi/30 hover:translate-x-0 hover:translate-y-0'
                  : '!bg-shu !text-kinari-light hover:translate-x-[4px] hover:translate-y-[4px] hover:shadow-[4px_4px_0_0_#1a1a1a]'
                  }`}
              >
                {language === 'id' ? 'Mulai Kuis' : 'Start Quiz'}
              </Button>

              {/* Susun Balok — mode grammar: susun balok kalimat. */}
              {activeKanaType === 'grammar' && (
                <>
                  <div className="w-full mt-6">
                    <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-sumi/50 mb-3">
                      {language === 'id' ? 'Jumlah Soal Susun Balok' : 'Scramble Question Count'}
                    </p>
                    <div className="flex gap-2 flex-wrap">
                      {[10, 20, 50, 106].map(n => (
                        <button
                          key={n}
                          onClick={() => setScrambleCount(n)}
                          className={`px-6 py-3 border-[3px] border-sumi font-bold text-sm tracking-widest uppercase transition-all shadow-[4px_4px_0_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_#1a1a1a] ${
                            scrambleCount === n
                              ? 'bg-sumi text-kinari-light translate-x-[2px] translate-y-[2px] shadow-[2px_2px_0_0_#1a1a1a]'
                              : 'bg-kinari text-sumi hover:bg-kinari-light'
                          }`}
                        >
                          {n === 106 ? (language === 'id' ? 'Semua' : 'All') : n}
                        </button>
                      ))}
                    </div>
                  </div>
                  <Button
                    onClick={handleStartScramble}
                    className="w-full mt-4 py-5 text-base sm:text-lg tracking-[0.3em] font-black uppercase border-[4px] border-sumi rounded-none shadow-[8px_8px_0_0_#1a1a1a] transition-all !bg-matcha !text-kinari-light hover:translate-x-[4px] hover:translate-y-[4px] hover:shadow-[4px_4px_0_0_#1a1a1a]"
                  >
                    {language === 'id' ? '⑂ Susun Balok Kalimat' : '⑂ Sentence Blocks'}
                  </Button>
                </>
              )}
            </div>

            {/* Full Hiragana Challenge */}
            <div className="border-t-[4px] border-sumi pt-12 mt-4 relative">
          <div className="absolute inset-0 bg-seigaiha opacity-[0.025] pointer-events-none rounded-sm"></div>
          <div className="flex items-center gap-4 mb-6 relative z-10">
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-shu">
              {language === 'id' ? 'Level Bos' : 'Boss Level'}
            </span>
            <div className="h-[2px] flex-1 bg-shu/20"></div>
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-shu">全文字</span>
          </div>
          <div className="relative z-10 bg-sumi p-8 sm:p-10 border-[4px] border-sumi shadow-[12px_12px_0_0_rgba(211,56,47,0.4)] relative overflow-hidden group cursor-pointer hover:shadow-[8px_8px_0_0_rgba(211,56,47,0.6)] hover:translate-x-[4px] hover:translate-y-[4px] transition-all"
            onClick={handleFullChallenge}
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle,currentColor_1px,transparent_1px)] bg-[length:12px_12px] text-kinari-light/5 pointer-events-none"></div>
            <div className="absolute -right-8 -top-8 text-[14rem] font-serif text-kinari-light opacity-[0.04] pointer-events-none select-none leading-none">全</div>
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold tracking-[0.4em] uppercase text-shu mb-3">
                  {language === 'id'
                    ? `Mode Sulit · Semua ${(activeKanaType === 'kotoba' || activeKanaType === 'kanji' || activeKanaType === 'grammar') ? 'Kategori' : 'Baris'} · ${activeKanaType === 'kotoba'
                      ? `${Object.keys(kotobaKanjiData).length} Kata Ber-kanji`
                      : `${activeData.length} ${activeKanaType === 'kanji' ? 'Kanji' : activeKanaType === 'grammar' ? 'Pola' : 'Karakter'}`}`
                    : `Hard Mode · All ${(activeKanaType === 'kotoba' || activeKanaType === 'kanji' || activeKanaType === 'grammar') ? 'Categories' : 'Rows'} · ${activeKanaType === 'kotoba'
                      ? `${Object.keys(kotobaKanjiData).length} Words with Kanji`
                      : `${activeData.length} ${activeKanaType === 'kanji' ? 'Kanji' : activeKanaType === 'grammar' ? 'Patterns' : 'Characters'}`}`
                  }
                </div>
                <h3 className="text-3xl sm:text-4xl font-serif font-black text-kinari-light leading-tight tracking-tight">
                  Full {activeKanaType === 'kotoba' ? 'Kotoba' : activeKanaType === 'kanji' ? '漢字 Kanji' : activeKanaType === 'grammar' ? '文法 Grammar' : activeKanaType === 'hiragana' ? 'Hiragana' : 'Katakana'}<br />
                  <span className="text-shu">{language === 'id' ? 'Tantangan Penuh' : 'Challenge'}</span>
                </h3>
              </div>
              <div className="w-16 h-16 rounded-full border-[3px] border-shu text-shu flex items-center justify-center group-hover:bg-shu group-hover:text-kinari-light transition-all flex-shrink-0">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="group-hover:translate-x-1 transition-transform"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
              </div>
            </div>
          </div>
        </div>
        </>
        )}
      </div>
    </div>
  );
}