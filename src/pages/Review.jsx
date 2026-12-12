import { useState, useEffect, useRef, useMemo } from "react";
import { motion } from "motion/react";
import { useNavigate } from "react-router-dom";
import { Volume2 } from "lucide-react";
import { useItemProgress, REVIEW_QUEUE_CAP } from "../features/progress/ProgressContext";
import { useLanguage } from "../context/LanguageContext";
import { playDramaticAudio } from "../utils/audio";
import { useEffectLayer } from "../features/effects/EffectContext";

import hiraganaData from "../data/hiragana.json";
import katakanaData from "../data/katakana.json";
import kotobaData from "../data/kotoba.json";
import grammarData from "../data/grammar.json";
import kanjiData from "../data/kanji.json";
import poemsData from "../data/poems.json";

import { Button } from "../components/ui/Button";
import { EraPaper } from "../components/EraPaper";
import { Furigana } from "../components/Furigana";
import { decorateKotobaItems } from "../features/quiz/kotobaReading";
import kotobaKanjiData from "../data/kotobaKanji.json";
import { goBackOr } from "../features/profile/backNav";

// Kotoba ditulis dengan kanji asli + furigana (gaya buku pelajaran), bukan kana
// murni — supaya review ikut melatih bentuk kanji kata yang sama.
const allData = decorateKotobaItems([
  ...hiraganaData,
  ...katakanaData,
  ...kotobaData,
  ...grammarData,
  ...kanjiData,
  ...poemsData.map((p) => ({
    id: p.id,
    char: p.title,
    romaji: p.titleReading,
    meaning: p.meaning,
    meaning_id: p.meaning_id,
    type: 'poem',
  })),
], kotobaKanjiData);

function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function Review() {
  const { weakItems, recordAnswer } = useItemProgress();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const timerRef = useRef(null);
  const { triggerEffect, resetEffectStreak, endQuizSession } = useEffectLayer();

  // Streak efek di-review mulai dari 0 setiap sesi.
  useEffect(() => { resetEffectStreak(); }, [resetEffectStreak]);

  // Keluar dari halaman review → bar energi kutukan ikut hilang.
  useEffect(() => () => endQuizSession(), [endQuizSession]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const [isReviewing, setIsReviewing] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sessionQueue, setSessionQueue] = useState([]);
  const [options, setOptions] = useState([]);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isCorrect, setIsCorrect] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);

  // Map weakItems (IDs) to actual character objects.
  // Map, bukan allData.find per id: 300 kartu × ~2000 data = 600k banding tiap render.
  // Di-cap REVIEW_QUEUE_CAP: cuma segitu yang bisa dikerjakan sekali duduk, dan
  // grid 300 kartu bikin halaman berat tanpa guna.
  const globalWeakCharacters = useMemo(() => {
    const byId = new Map(allData.map((it) => [it.id, it]));
    return weakItems.slice(0, REVIEW_QUEUE_CAP).map((id) => byId.get(id)).filter(Boolean);
  }, [weakItems]);

  const currentWeakChar = sessionQueue[currentIndex];

  useEffect(() => {
    if (isReviewing && currentWeakChar) {
      let pool = [];
      if (currentWeakChar.script === 'hiragana' || currentWeakChar.id?.startsWith('hira_') || currentWeakChar.type === 'hiragana') pool = hiraganaData;
      else if (currentWeakChar.script === 'katakana' || currentWeakChar.id?.startsWith('kata_') || currentWeakChar.type === 'katakana') pool = katakanaData;
      else if (currentWeakChar.type === 'kotoba') pool = kotobaData;
      else if (currentWeakChar.type === 'grammar') pool = grammarData;
      else if (currentWeakChar.type === 'kanji') pool = kanjiData;
      else if (currentWeakChar.type === 'poem') pool = poemsData;

      const getDisplaySig = (it) => {
        if (!it) return [];
        const sigs = [];
        if (it.type === 'grammar') {
          if (it.char) sigs.push(`g_char:${it.char.trim()}`);
          if (it.answer) sigs.push(`g_ans:${it.answer.trim().toLowerCase()}`);
        } else if (it.type === 'kotoba' || it.type === 'kanji') {
          if (it.meaning) sigs.push(`mean_en:${it.meaning.trim().toLowerCase()}`);
          if (it.meaning_id) sigs.push(`mean_id:${it.meaning_id.trim().toLowerCase()}`);
        } else if (it.type === 'poem') {
          if (it.title) sigs.push(`poem_title:${it.title.trim()}`);
        } else {
          if (it.romaji) sigs.push(`romaji:${it.romaji.trim().toLowerCase()}`);
          if (it.char) sigs.push(`char:${it.char.trim()}`);
        }
        return sigs;
      };

      const hasCollision = (cand, existing) => {
        const cSigs = getDisplaySig(cand);
        if (cSigs.length === 0) return false;
        for (const item of existing) {
          const iSigs = getDisplaySig(item);
          for (const s of cSigs) {
            if (iSigs.includes(s)) return true;
          }
        }
        return false;
      };

      const distractorsRaw = pool.filter(item => item.id !== currentWeakChar.id && !hasCollision(item, [currentWeakChar]));

      // Try to get same category distractors if possible
      let candidates = [];
      if (currentWeakChar.category) {
        const sameCat = distractorsRaw.filter(d => d.category === currentWeakChar.category);
        const others = distractorsRaw.filter(d => d.category !== currentWeakChar.category);
        candidates = [...shuffle(sameCat), ...shuffle(others)];
      } else {
        candidates = shuffle(distractorsRaw);
      }

      const distractors = [];
      const chosen = [currentWeakChar];
      for (const cand of candidates) {
        if (distractors.length >= 3) break;
        if (!hasCollision(cand, chosen)) {
          distractors.push(cand);
          chosen.push(cand);
        }
      }

      // Fallback bila opsi unik kurang dari 3
      if (distractors.length < 3) {
        for (const cand of pool.filter(item => item.id !== currentWeakChar.id)) {
          if (distractors.length >= 3) break;
          if (!chosen.some(c => c.id === cand.id)) {
            distractors.push(cand);
            chosen.push(cand);
          }
        }
      }

      const newOptions = shuffle([currentWeakChar, ...distractors]);
      setOptions(newOptions);
      setIsAnswered(false);
      setSelectedOption(null);
      setIsCorrect(null);
    }
  }, [isReviewing, currentIndex, currentWeakChar]);

  const handleOptionClick = (option) => {
    if (isAnswered) return;

    const correct = option.id === currentWeakChar.id;
    recordAnswer(currentWeakChar.id, correct, 10, 'review');
    setSelectedOption(option.id);
    setIsCorrect(correct);
    setIsAnswered(true);

    if (correct) {
      triggerEffect('correct');
    } else {
      triggerEffect('wrong');
    }

    // For kana, auto-advance. For others, let them click Next.
    const isKana = currentWeakChar.script === 'hiragana' || currentWeakChar.script === 'katakana' || currentWeakChar.id?.startsWith('hira_') || currentWeakChar.id?.startsWith('kata_') || currentWeakChar.type === 'hiragana' || currentWeakChar.type === 'katakana' || ['seion', 'dakuon', 'handakuon', 'yoon'].includes(currentWeakChar.type);

    if (isKana) {
      timerRef.current = setTimeout(() => {
        handleNextQuestion(correct);
      }, 800);
    }
  };

  const handleNextQuestion = () => {
    // Apapun yang terjadi (mau bener atau salah), 
    // kita cukup maju ke soal berikutnya di antrean review.
    setCurrentIndex(prev => prev + 1);
  };

  // Keyboard navigation for Review session
  useEffect(() => {
    if (!isReviewing || !currentWeakChar) return;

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
          handleOptionClick(options[index]);
        }
      }

      if (isAnswered && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        handleNextQuestion();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isReviewing, currentWeakChar, isAnswered, options]);

  // Check end of review session
  useEffect(() => {
    if (isReviewing && currentIndex >= sessionQueue.length) {
      endQuizSession();    // Sesi review kelar → domain & bar padam
      setIsReviewing(false);
      setCurrentIndex(0);
      setSessionQueue([]); // Bersihin antrean pas kelar
    }
  }, [isReviewing, currentIndex, sessionQueue.length, endQuizSession]);

  // View 1: Empty State
  if (!isReviewing && globalWeakCharacters.length === 0) {
    return (
      <div className="relative max-w-4xl mx-auto px-4 sm:px-8 py-12 sm:py-20 min-h-screen flex flex-col items-center justify-center">
        <EraPaper />
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-seigaiha opacity-[0.03] pointer-events-none rounded-full blur-xl"></div>
        <div className="text-center relative z-10">
          <div className="w-16 h-16 sm:w-20 sm:h-20 border-[4px] border-sumi/20 rounded-full flex items-center justify-center mx-auto mb-8">
            <span className="text-sumi/40 text-2xl font-serif">無</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-serif text-sumi mb-6 font-bold tracking-tight">
            {language === 'id' ? 'Pikiranmu jernih.' : 'Your mind is clear.'}
          </h2>
          <p className="text-xs sm:text-sm tracking-[0.2em] font-bold uppercase text-sumi/60 mb-12">
            {language === 'id' ? 'Tidak ada materi lemah yang perlu diulang saat ini.' : 'You have no weak characters to review right now.'}
          </p>
          <Button
            onClick={() => navigate('/')}
            className="!bg-kinari !text-sumi border-[3px] border-sumi uppercase tracking-widest font-bold shadow-[4px_4px_0_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_#1a1a1a] transition-all rounded-none px-8 py-4"
          >
            {language === 'id' ? 'Kembali ke Beranda' : 'Return Home'}
          </Button>
        </div>
      </div>
    );
  }

  // View 2: Pre-Review List
  if (!isReviewing && globalWeakCharacters.length > 0) {
    return (
      <div className="relative max-w-4xl mx-auto px-4 sm:px-8 py-12 sm:py-20 min-h-screen">
        <EraPaper />
        <button
          onClick={() => navigate('/')}
          className="text-[10px] uppercase tracking-[0.3em] font-bold text-sumi/60 hover:text-shu transition-colors flex items-center gap-2 mb-6 group"
        >
          <span className="group-hover:-translate-x-1 transition-transform">←</span> {language === 'id' ? 'Kembali' : 'Back'}
        </button>
        <header className="mb-8 sm:mb-12 border-b-[4px] border-sumi pb-6 sm:pb-8 relative">
          <div className="absolute top-0 right-0 w-32 h-32 bg-asanoha opacity-10 pointer-events-none transform translate-x-1/4 -translate-y-1/4"></div>
          <h1 className="text-4xl sm:text-7xl font-serif font-black text-sumi tracking-tighter relative z-10 flex flex-wrap items-center gap-3 sm:gap-4">
            {language === 'id' ? 'Target' : 'Targeted'} <span className="text-shu">Review</span>
            <span className="bg-shu text-kinari-light text-xl sm:text-2xl px-3 sm:px-4 py-0.5 sm:py-1 rounded-full shadow-sm ml-1 sm:ml-2 mt-1 sm:mt-2">{Math.min(globalWeakCharacters.length, REVIEW_QUEUE_CAP)}</span>
          </h1>
          <p className="text-xs font-bold tracking-[0.2em] sm:tracking-[0.3em] uppercase text-sumi/60 mt-3 sm:mt-4 relative z-10">
            {language === 'id' ? 'Taklukkan titik lemahmu' : 'Conquer your weak points'}
          </p>
        </header>

        <div className="bg-kinari p-8 sm:p-12 border-[4px] border-sumi shadow-[8px_8px_0_0_#1a1a1a] mb-16 relative">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[radial-gradient(circle,currentColor_2px,transparent_2px)] bg-[length:8px_8px] text-sumi/10 opacity-50 pointer-events-none"></div>

          <div className="flex flex-wrap gap-4 relative z-10">
            {globalWeakCharacters.map((item, idx) => (
              <div key={idx} className="flex items-baseline gap-2 bg-kinari-light px-5 py-3 border-[3px] border-sumi/10 shadow-sm">
                <span className={`font-serif text-shu font-black ${item.type === 'grammar' ? 'text-xl' : 'text-3xl'}`}>
                  {item.furigana ? <Furigana text={item.furigana} /> : item.char}
                </span>
                <span className="text-xs text-sumi/60 font-bold uppercase tracking-widest">
                  {item.type === 'grammar' ? item.answer : item.type === 'kotoba' || item.type === 'kanji' || item.type === 'poem' ? item.meaning : item.romaji}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-center">
          <Button
            onClick={() => {
              // Cap harian: 300 kartu sekali duduk = bubar. 60 paling telat dulu.
              setSessionQueue(shuffle(globalWeakCharacters));
              setCurrentIndex(0);
              setIsReviewing(true);
            }}
            className="w-full sm:w-auto px-16 py-6 sm:py-8 text-xl sm:text-2xl tracking-[0.3em] font-black uppercase border-[4px] border-sumi rounded-none shadow-[8px_8px_0_0_#1a1a1a] transition-all !bg-shu !text-kinari-light hover:translate-x-[4px] hover:translate-y-[4px] hover:shadow-[4px_4px_0_0_#1a1a1a]"
          >
            {language === 'id' ? 'Mulai Review' : 'Start Review'}
          </Button>
        </div>
      </div>
    );
  }

  // View 3: Active Review Session
  if (isReviewing && currentWeakChar) {
    const isKotoba = currentWeakChar.type === 'kotoba';
    const isKanji = currentWeakChar.type === 'kanji';
    const isGrammar = currentWeakChar.type === 'grammar';
    const isPoem = currentWeakChar.type === 'poem';
    const isKana = !isKotoba && !isKanji && !isGrammar && !isPoem;

    return (
      <div data-quiz-shell className="relative max-w-4xl mx-auto px-4 sm:px-8 py-12 sm:py-20 min-h-screen flex flex-col">
        <EraPaper />
        <div className="absolute top-0 right-0 w-64 h-64 bg-seigaiha opacity-[0.03] pointer-events-none transform translate-x-1/4 -translate-y-1/4"></div>

        <header className="flex justify-between items-end mb-12 border-b-[4px] border-sumi pb-6 relative z-10">
          <div className="text-xs sm:text-sm uppercase tracking-[0.3em] font-bold text-sumi/60">
            Reviewing <span className="text-shu text-lg sm:text-xl">{currentIndex + 1}</span> {language === 'id' ? 'dari' : 'of'} {sessionQueue.length}
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => goBackOr(navigate, "/")}
              className="text-[10px] uppercase tracking-[0.3em] font-bold text-sumi/60 hover:text-shu transition-colors flex items-center gap-2 mb-6 group relative z-20 w-fit"
            >
              <span className="group-hover:-translate-x-1 transition-transform">←</span> {language === 'id' ? 'Kembali' : 'Back'}
            </button>
            <button
              onClick={() => navigate('/')}
              className="text-[10px] uppercase tracking-[0.3em] font-bold text-sumi/40 hover:text-shu transition-colors"
            >
              {language === 'id' ? 'Beranda' : 'Home'}
            </button>
            <button
              onClick={() => {
                endQuizSession();   // Keluar di tengah sesi → domain & bar padam
                setIsReviewing(false);
                setCurrentIndex(0);
                setSessionQueue([]);
              }}
              className="text-[10px] uppercase tracking-[0.3em] font-bold text-sumi/40 hover:text-shu transition-colors"
            >
              {language === 'id' ? 'Akhiri Review' : 'End Review'}
            </button>
          </div>
        </header>

        <div className="flex-1 flex flex-col items-center justify-center relative z-10 pb-16">
          <motion.div
            key={currentWeakChar.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 22 }}
            className={`w-full max-w-lg mb-8 ${isKana ? 'flex flex-col items-center' : ''}`}
          >
            {isKana ? (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); playDramaticAudio(currentWeakChar.char); }}
                  className="w-10 h-10 rounded-full border-[3px] border-sumi text-sumi flex items-center justify-center bg-kinari-light/80 shadow-[2px_2px_0_0_#1a1a1a] z-20 hover:bg-sumi hover:text-kinari-light hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all mb-6"
                >
                  <Volume2 size={20} />
                </button>
                <h2 className="text-7xl sm:text-9xl md:text-[11rem] lg:text-[13rem] font-serif font-black text-shu leading-none select-none drop-shadow-sm text-center break-words max-w-full">
                  {currentWeakChar.char}
                </h2>
              </>
            ) : (
              <div className="bg-kinari border-[4px] border-sumi shadow-[8px_8px_0_0_#1a1a1a] p-6 sm:p-12 flex flex-col items-center gap-4 relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle,currentColor_1.5px,transparent_1.5px)] bg-[length:14px_14px] text-sumi/[0.03] pointer-events-none"></div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const textToSpeak = isGrammar ? (currentWeakChar.question || currentWeakChar.char).replace('___', currentWeakChar.char) : currentWeakChar.char;
                    playDramaticAudio(textToSpeak);
                  }}
                  className="w-9 h-9 rounded-full border-[3px] border-sumi text-sumi flex items-center justify-center bg-kinari-light/80 shadow-[2px_2px_0_0_#1a1a1a] hover:bg-sumi hover:text-kinari-light hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all self-end relative z-10"
                >
                  <Volume2 size={18} />
                </button>

                {isGrammar ? (
                  <h2 className="text-xl sm:text-3xl font-serif font-black text-sumi leading-normal select-none relative z-10 px-2 text-center break-words max-w-full">
                    {currentWeakChar.question || currentWeakChar.char}
                  </h2>
                ) : (
                  <h2 className="text-5xl sm:text-7xl md:text-8xl lg:text-9xl font-serif font-black text-sumi leading-tight select-none relative z-10 text-center break-words max-w-full">
                    {currentWeakChar.furigana ? <Furigana text={currentWeakChar.furigana} /> : currentWeakChar.char}
                  </h2>
                )}

                {isAnswered && !isGrammar && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col items-center gap-1 border-t-[2px] border-sumi/10 pt-4 mt-2 relative z-10 w-full"
                  >
                    {!isKanji && (
                      <span className="text-base sm:text-lg font-bold tracking-widest text-sumi/50 uppercase">
                        {currentWeakChar.romaji}
                      </span>
                    )}
                    {isKanji && (
                      <div className="flex flex-wrap justify-center gap-3 mb-2">
                        <div className="flex flex-col items-center px-4 py-2 border-[2px] border-sumi/20 bg-kinari-light">
                          <span className="text-[9px] font-black tracking-[0.3em] uppercase text-sumi/40 mb-1">On-yomi</span>
                          <span className="text-base font-bold text-sumi font-serif">{currentWeakChar.onyomi}</span>
                        </div>
                        <div className="flex flex-col items-center px-4 py-2 border-[2px] border-ai/30 bg-kinari-light">
                          <span className="text-[9px] font-black tracking-[0.3em] uppercase text-ai/60 mb-1">Kun-yomi</span>
                          <span className="text-base font-bold text-ai font-serif">{currentWeakChar.kunyomi}</span>
                        </div>
                      </div>
                    )}
                    <span className="text-lg sm:text-xl font-serif font-bold text-sumi">
                      {currentWeakChar.meaning}
                    </span>
                    {currentWeakChar.meaning_id && (
                      <span className="text-sm text-sumi/60 font-medium">
                        {currentWeakChar.meaning_id}
                      </span>
                    )}
                  </motion.div>
                )}
              </div>
            )}
          </motion.div>

          <div className="grid grid-cols-2 gap-4 sm:gap-6 w-full max-w-lg">
            {options.map((option) => {
              const isThisSelected = selectedOption === option.id;
              const isThisCorrect = option.id === currentWeakChar.id;
              const showCorrect = isAnswered && isThisCorrect;
              const showWrong = isThisSelected && !isCorrect;

              let btnClass = "bg-kinari border-[4px] border-sumi shadow-[6px_6px_0_0_#1a1a1a] transition-all p-4 sm:p-6 font-bold text-sumi flex items-center justify-center rounded-none ";

              if (isGrammar) {
                btnClass += " text-3xl sm:text-4xl font-serif tracking-wider";
              } else if (!isKana) {
                btnClass += " text-sm sm:text-base leading-snug min-h-[70px]";
              } else {
                btnClass += " text-2xl sm:text-3xl tracking-widest";
              }

              if (!isAnswered) {
                btnClass += " hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_0_#1a1a1a] hover:bg-kinari-light active:bg-ai active:text-kinari-light active:translate-x-[6px] active:translate-y-[6px] active:shadow-none cursor-pointer";
              } else {
                if (showCorrect) {
                  btnClass += " !bg-matcha !text-white translate-x-[2px] translate-y-[2px] !shadow-[4px_4px_0_0_#1a1a1a]";
                } else if (showWrong) {
                  btnClass += " !bg-shu !text-white translate-x-[2px] translate-y-[2px] !shadow-[4px_4px_0_0_#1a1a1a]";
                } else {
                  btnClass += " opacity-50 cursor-not-allowed";
                }
              }

              const displayContent = isGrammar ? option.answer :
                (!isKana ? ((language === 'id' && option.meaning_id) ? option.meaning_id : option.meaning) : option.romaji);

              return (
                <motion.button
                  key={option.id}
                  onClick={() => handleOptionClick(option)}
                  data-correct={isThisCorrect || undefined}
                  animate={
                    showCorrect && isThisSelected ? { scale: [1, 1.05, 1] }
                      : showWrong ? { x: [0, -10, 10, -10, 10, 0] }
                        : {}
                  }
                  transition={{ duration: 0.4 }}
                  className={btnClass}
                  disabled={isAnswered}
                >
                  <span className={!isKana ? "text-center font-serif" : ""}>
                    {displayContent}
                  </span>
                </motion.button>
              );
            })}
          </div>

          {/* Next Button for non-Kana items */}
          {isAnswered && !isKana && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-lg mt-6"
            >
              <div className={`w-full mb-4 py-3 text-center font-bold text-sm uppercase tracking-widest border-[3px] ${isCorrect
                ? 'bg-matcha/10 border-matcha text-matcha'
                : 'bg-shu/10 border-shu text-shu'
                }`}>
                {isCorrect
                  ? (language === 'id' ? '✓ Benar!' : '✓ Correct!')
                  : (language === 'id' ? '✗ Salah — lihat jawaban yang benar di atas' : '✗ Wrong — the correct answer is highlighted')
                }
              </div>
              <Button
                onClick={() => handleNextQuestion()}
                className="w-full !bg-sumi !text-kinari-light border-[4px] border-sumi uppercase tracking-[0.2em] font-black shadow-[6px_6px_0_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_0_#1a1a1a] transition-all rounded-none py-5 text-lg"
              >
                {language === 'id' ? 'Selanjutnya →' : 'Next →'}
              </Button>
            </motion.div>
          )}

        </div>
      </div>
    );
  }

  return null;
}