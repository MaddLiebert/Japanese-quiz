import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { rollPackId, packIdsForEra } from '../packs/packs';
import { cosmeticIdsForEra, getCosmetic, rollCosmeticId, COSMETIC_KIND } from '../cosmetics/cosmetics';
import { getItem, addItem, removeItem } from '../items/items';
import { applyStreakBonus } from './streak';
import { WRITE_GATE_KEY } from '../writing/writeGate';
import { GOGO_KEY } from '../news/gogo';
import { MEIJI_SETTINGS_KEY } from '../meiji/meijiSettings';
import { COMPANION_KEY } from '../companion/questions';
import { emptyExamRecord, mergeExamRecord, n5BadgesFor } from '../n5exam/certificate';
import { dateKey, emptyQuests, ensureToday, bumpEvent, canClaim, markClaimed, questDef, SIDE_SOURCES, emptyWeekly, ensureWeek, weekBump, weekKey, canClaimWeek, markWeekClaimed, weeklyQuestDef } from '../quests/quests';
import { bumpDaily } from './dailyLog';
import { emptySeen, ensureSeen, markSeen, ensureTutorialHidden } from '../tutorial/tutorials';
import { emptyCinematics, ensureCinematics, markCinematicSeen as markCine } from '../cinematic/cinematics';
import { getRankName, gateXp } from './rank';
// 多元 LAPIS 2 & 3 — franchise (dibeli) + karakter (gacha). Modul murni.
import { canBuyFranchise, addFranchise, equipFranchise as equipFranchiseState, franchiseById } from '../anime/franchises';
import { charactersOf } from '../anime/characters';

// Plafon SRS: 2^streak meledak (streak 10 = 1024 hari → kartu lenyap dari antrian).
const SRS_MAX_DAYS = 180;
// Plafon antrian Review harian — 300 kartu sekaligus = mustahil diselesaikan.
export const REVIEW_QUEUE_CAP = 60;

// Fungsi ini jagoan buat ngambil tanggal LOKAL HP/Laptop (YYYY-MM-DD)
const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Baca JSON dari localStorage tanpa bikin app crash kalau datanya korup.
const safeParse = (raw, fallback) => {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

// --- USER STATS CONTEXT ---
const UserStatsContext = createContext(null);
export const useUserStats = () => {
  const context = useContext(UserStatsContext);
  if (!context) throw new Error('useUserStats must be used within a ProgressProvider');
  return context;
};

// Rank pangkat 位階 — SATU sumber kebenaran di features/progress/rank.js.
// Tetap mengembalikan STRING nama rank (kontrak lama: gate fitur memakai
// `rank.startsWith('Shogun')`, lihat deathQuiz.js & n5exam.js).
export const getRank = (xp) => getRankName(xp);
// Rank untuk GERBANG fitur — pakai XP puncak, jadi penalti XP tak mengunci ulang.
export const getGateRank = (progress) => getRankName(gateXp(progress));

const DEFAULT_PROGRESS = {
  xp: 0,
  // XP puncak (sticky). Gerbang fitur memakai ini, bukan `xp` — penalti XP
  // (Death Quiz) tak boleh mengunci ulang fitur yang sudah terbuka.
  peakXp: 0,
  level: 1,
  accuracy: 0,
  weightedWinRate: 0,
  matchesPlayed: 0,
  medaru: 0,
  totalAnswered: 0,
  totalCorrect: 0,
  // Akurasi per tanggal, 30 hari terakhir (lihat features/progress/dailyLog.js).
  dailyLog: {},
  streak: 0,
  maxStreak: 0,
  ownedPacks: [],
  activePack: null,
  ownedItems: {},
  // 多元 LAPIS 2 (franchise dibeli) & LAPIS 3 (karakter di-gacha) + 推し.
  ownedFranchises: [],
  activeFranchise: null,
  ownedCharacters: {},
  oshiId: null,
  // 電脳 — kosmetik (isi gacha ハック): Frame ID 電脳ID + Skin HUD.
  ownedCosmetics: [],
  activeFrame: null,
  activeHud: null,
  n5Exam: emptyExamRecord(),
  lastActiveDate: getLocalDateString(),
  quests: emptyQuests(),
  weekly: emptyWeekly(),
  tutorialSeen: emptySeen(),
  tutorialHidden: false,
  cinematicsSeen: emptyCinematics(),
  // Profil publik 訪問 — opt-in, default TERTUTUP (docs/public-profile.md §3).
  // Satu sumber kebenaran: ditulis ke kolom server `is_public` lewat bundleToProfile.
  publicProfile: false,
  // Profil LENGKAP 訪問 — opt-in TERPISAH, default TERTUTUP. Membuka statistik
  // rinci + sertifikat N5 di server (`is_full_public`); implisit menyalakan data
  // dasar saat dibaca (docs/public-profile-full.md §3).
  publicProfileFull: false
};

const DIFFICULTY_MAP = { easy: 0.8, medium: 1.0, hard: 1.2 };
const WIN_GAIN_RATE = 0.1;   // fraksi jarak ke 100% yang ditempuh tiap menang
const LOSS_RATE = 0.15;      // fraksi WR yang hilang saat kalah total
const PER_WRONG_RATE = 0.02; // fraksi WR yang dipotong per jawaban salah (walau menang)
const MEDARU_PER_CORRECT = 2; // medaru yang didapat tiap jawaban benar

// Harga & refund gacha (mengikuti harga pack di registry PACKS).
const GACHA_PRICE_1X = 100;
const GACHA_PRICE_10X = 900;
const DUPLICATE_REFUND = 50; // refund per duplikat (keputusan user #2)

// --- ITEM PROGRESS CONTEXT ---
const ItemProgressContext = createContext(null);
export const useItemProgress = () => {
  const context = useContext(ItemProgressContext);
  if (!context) throw new Error('useItemProgress must be used within a ProgressProvider');
  return context;
};

const DEFAULT_ITEM_PROGRESS = {}; // { [itemId]: { correctCount, incorrectCount, streak, lastReviewed, nextReview, status } }

// --- ACHIEVEMENTS CONTEXT ---
const AchievementsContext = createContext(null);
export const useAchievements = () => {
  const context = useContext(AchievementsContext);
  if (!context) throw new Error('useAchievements must be used within a ProgressProvider');
  return context;
};

const DEFAULT_ACHIEVEMENTS = [];
export const ACHIEVEMENT_META = {
  // Scripts (6)
  hiragana_origin: { label: '平', title: 'Hiragana Origin', desc: 'Kuasai Hiragana', desc_en: 'Master Hiragana' },
  katakana_edge: { label: '片', title: 'Katakana Edge', desc: 'Kuasai Katakana', desc_en: 'Master Katakana' },
  kanji_slayer: { label: '斬', title: 'Kanji Slayer', desc: '50 Kanji Correct', desc_en: '50 Kanji Correct' },
  kanji_hell: { label: '獄', title: 'Kanji Hell', desc: '200 Kanji Correct', desc_en: '200 Kanji Correct' },
  eagle_eye: { label: '眼', title: 'Eagle Eye', desc: '500 Total Correct', desc_en: '500 Total Correct' },
  master_calligrapher: { label: '墨', title: 'Master Calligrapher', desc: '1000 Total Correct', desc_en: '1000 Total Correct' },
  // Writing (3) — dari fitur Latihan Menulis (書)
  first_stroke: { label: '一', title: 'First Stroke', desc: 'Lulus kuis tulis level Jiplak', desc_en: 'Pass Trace level writing quiz' },
  blind_writer: { label: '盲', title: 'Blind Writer', desc: 'Lulus kuis tulis level Buta', desc_en: 'Pass Blind level writing quiz' },
  blind_ten: { label: '闇', title: 'Dark Ink', desc: 'Lulus level Buta di 10 karakter', desc_en: 'Pass Blind level on 10 characters' },
  // Speaking (2) — dari fitur Latihan Bicara (話)
  first_voice: { label: '声', title: 'First Voice', desc: 'Selesaikan latihan bicara pertama', desc_en: 'Complete first speaking practice' },
  first_typing: { label: '打', title: 'First Keypress', desc: 'Benar pertama di Kuis Ketik', desc_en: 'First correct in Typing Quiz' },
  poem_reciter: { label: '詩', title: 'Poem Reciter', desc: 'Selesaikan 3 puisi', desc_en: 'Complete 3 poems' },
  // Language Arts (6)
  bunpo_student: { label: '文', title: 'Bunpo Student', desc: '10 Grammar sessions', desc_en: '10 Grammar sessions' },
  bunpo_master: { label: '典', title: 'Bunpo Master', desc: '50 Grammar sessions', desc_en: '50 Grammar sessions' },
  wordsmith: { label: '語', title: 'Wordsmith', desc: 'Master 100 Kotoba', desc_en: 'Master 100 Kotoba' },
  the_vault: { label: '蔵', title: 'The Vault', desc: 'Master 300 Kotoba', desc_en: 'Master 300 Kotoba' },
  dictionary_eater: { label: '辞', title: 'Dictionary Eater', desc: 'Master 500 Kotoba', desc_en: 'Master 500 Kotoba' },
  the_fluent: { label: '通', title: 'The Fluent', desc: '100 Grammar Correct', desc_en: '100 Grammar Correct' },
  // Auditory Path (4)
  golden_ears: { label: '聴', title: 'Golden Ears', desc: '5 Mondai chapters', desc_en: '5 Mondai chapters' },
  echo_of_truth: { label: '響', title: 'Echo of Truth', desc: '100% on long Mondai', desc_en: '100% on long Mondai' },
  sonic_wave: { label: '波', title: 'Sonic Wave', desc: '20 Mondai chapters', desc_en: '20 Mondai chapters' },
  inner_ear: { label: '心', title: 'Inner Ear', desc: 'Complete all Mondai', desc_en: 'Complete all Mondai' },
  // Warrior's Spirit (6)
  undefeated: { label: '不', title: 'Undefeated', desc: 'Streak belajar 15 hari', desc_en: '15-day study streak' },
  godlike: { label: '神', title: 'Godlike', desc: 'Streak belajar 50 hari', desc_en: '50-day study streak' },
  persistent: { label: '極', title: 'Persistent', desc: 'Streak belajar 7 hari', desc_en: '7-day study streak' },
  eternal_soul: { label: '魂', title: 'Eternal Soul', desc: 'Streak belajar 30 hari', desc_en: '30-day study streak' },
  consistent: { label: '恒', title: 'Consistent', desc: 'Streak belajar 100 hari', desc_en: '100-day study streak' },
  void: { label: '無', title: 'Void', desc: '100 Correct in one sitting', desc_en: '100 Correct in one sitting' },
  // Combat Prowess (4)
  lightning_bolt: { label: '雷', title: 'Lightning Bolt', desc: 'Sub-2s per question', desc_en: 'Sub-2s per question' },
  bullseye: { label: '的', title: 'Bullseye', desc: '100% Accuracy (min 20)', desc_en: '100% Accuracy (min 20)' },
  hurricane: { label: '疾', title: 'Hurricane', desc: 'Clear 50 questions fast', desc_en: 'Clear 50 questions fast' },
  awakened: { label: '覚', title: 'Awakened', desc: '10 correct in <20s', desc_en: '10 correct in <20s' },
  // Hermit's Habits (6)
  night_owl: { label: '夜', title: 'Night Owl', desc: 'Study after 23:00', desc_en: 'Study after 23:00' },
  early_bird: { label: '暁', title: 'Early Bird', desc: 'Study before 07:00', desc_en: 'Study before 07:00' },
  purifier: { label: '清', title: 'Purifier', desc: 'Clear all Weak Items', desc_en: 'Clear all Weak Items' },
  busy_samurai: { label: '忙', title: 'Busy Samurai', desc: 'Study 3x/day', desc_en: 'Study 3x/day' },
  no_rest: { label: '休', title: 'No Rest', desc: 'Study on weekends', desc_en: 'Study on weekends' },
  festival_goer: { label: '祭', title: 'Festival Goer', desc: 'Study on holiday', desc_en: 'Study on holiday' },
  // Rank & Prestige (5)
  novice: { label: '初', title: 'Novice', desc: '100 XP', desc_en: '100 XP' },
  warrior: { label: '武', title: 'Warrior', desc: '1,000 XP', desc_en: '1,000 XP' },
  venerable: { label: '伯', title: 'Venerable', desc: '5,000 XP', desc_en: '5,000 XP' },
  grand_shogun: { label: '将', title: 'Grand Shogun', desc: '10,000 XP', desc_en: '10,000 XP' },
  zenith: { label: '頂', title: 'The Zenith', desc: 'Level 1000 Achieved', desc_en: 'Level 1000 Achieved' },
  // N5 Exam 模擬試験 (3) — sertifikat kelulusan ujian tiruan JLPT N5
  n5_gokaku: { label: '合', title: 'N5 合格', desc: 'Lulus Ujian N5 模擬試験', desc_en: 'Pass N5 Exam (mock test)' },
  n5_yuushuu: { label: '優', title: 'N5 優良', desc: 'Lulus dengan skor ≥140/180', desc_en: 'Pass with score ≥140/180' },
  n5_kanpeki: { label: '満', title: 'N5 満点', desc: 'Skor sempurna 180/180', desc_en: 'Perfect score 180/180' },
};

// ── Migrasi state lama (ownedEffects/activeEffect) → packs ──────────────────
const migratePacks = (p) => {
  if (!p) return p;
  const legacyOwned = Array.isArray(p.ownedEffects) ? p.ownedEffects : null;
  if (legacyOwned) {
    p.ownedPacks = [...new Set([...(p.ownedPacks || []), ...legacyOwned])];
    if (p.activePack == null && p.activeEffect != null) p.activePack = p.activeEffect;
    delete p.ownedEffects;
    delete p.activeEffect;
  }
  return p;
};

export const ProgressProvider = ({ children }) => {
  // 1. User Stats State
  const [progress, setProgress] = useState(() => {
    const saved = localStorage.getItem('user_progress_v2');
    if (!saved) return DEFAULT_PROGRESS;
    try {
      const parsed = JSON.parse(saved);
      // Merge dengan default (backfill field hilang) + migrasi state pack.
      const merged = migratePacks({ ...DEFAULT_PROGRESS, ...(parsed || {}) });
      // Backfill XP puncak: profil lama belum punya `peakXp` → anggap xp sekarang
      // sebagai puncak, supaya gate yang sudah terbuka tidak mendadak terkunci.
      merged.peakXp = Math.max(Number(merged.peakXp) || 0, Number(merged.xp) || 0);
      merged.quests = ensureToday(merged.quests);
      merged.weekly = ensureWeek(merged.weekly);
      merged.tutorialSeen = ensureSeen(merged.tutorialSeen);
      merged.cinematicsSeen = ensureCinematics(merged.cinematicsSeen);
      merged.tutorialHidden = ensureTutorialHidden(merged.tutorialHidden);
      return merged;
    } catch {
      return DEFAULT_PROGRESS;
    }
  });

  // Ref agar pembacaan saldo selalu fresh (mis. di spendMedaru)
  const progressRef = useRef(progress);
  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  const [username, setUsername] = useState(() => {
    return localStorage.getItem('username') || '';
  });

  // v3.0: fitur 戸籍 "Buku Hidupmu" dihapus. Bersihkan sisa key-nya di perangkat
  // pemain lama supaya tidak jadi sampah permanen di localStorage.
  useEffect(() => {
    try { localStorage.removeItem('app_koseki_v1'); } catch { /* diblokir */ }
  }, []);

  // 2. Item Progress State
  const [itemProgress, setItemProgress] = useState(() => {
    const parsed = safeParse(localStorage.getItem('item_progress_v2'), DEFAULT_ITEM_PROGRESS);
    return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : DEFAULT_ITEM_PROGRESS;
  });

  // 3. Achievements State
  const [achievements, setAchievements] = useState(() => {
    const parsed = safeParse(localStorage.getItem('achievements_unlocked_v2'), DEFAULT_ACHIEVEMENTS);
    const arr = Array.isArray(parsed) ? parsed : DEFAULT_ACHIEVEMENTS;
    // Buang ID hantu legacy tanpa meta (mis. '100_xp', 'clean_up', 'speed_demon')
    // supaya hitungan cap di Home & Profil selalu akurat.
    return arr.filter((id) => ACHIEVEMENT_META[id]);
  });

  const [selectedBadges, setSelectedBadges] = useState(() => {
    const parsed = safeParse(localStorage.getItem('selected_badges'), []);
    const arr = Array.isArray(parsed) ? parsed : [];
    return arr.filter((id) => ACHIEVEMENT_META[id]);
  });

  // Effect to save User Stats
  useEffect(() => {
    localStorage.setItem('username', username);
    localStorage.setItem('user_progress_v2', JSON.stringify(progress));
  }, [username, progress]);

  // Effect to save Item Progress
  useEffect(() => {
    localStorage.setItem('item_progress_v2', JSON.stringify(itemProgress));
  }, [itemProgress]);

  // Effect to save Achievements
  useEffect(() => {
    localStorage.setItem('achievements_unlocked_v2', JSON.stringify(achievements));
  }, [achievements]);

  useEffect(() => {
    localStorage.setItem('selected_badges', JSON.stringify(selectedBadges));
  }, [selectedBadges]);

  // Derived Weak Items
  const weakItems = useMemo(() => {
    const weakIds = [];
    const today = getLocalDateString();
    
    Object.entries(itemProgress).forEach(([itemId, stats]) => {
      // Masuk weak queue jika pernah dikerjakan dan sudah waktunya direview
      // ATAU statusnya masih 'learning' (sedang susah-susahnya)
      if (stats.nextReview <= today || stats.status === 'learning') {
         weakIds.push({ id: itemId, due: stats.nextReview || '' });
      }
    });
    // Paling telat dulu — cap antrian di Review jadi memotong ekor, bukan acak.
    weakIds.sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
    return weakIds.map((w) => w.id);
  }, [itemProgress]);

  const checkAchievements = useCallback(() => {
    setAchievements(prev => {
      const next = [...prev];
      const add = (id) => { if (!next.includes(id)) next.push(id); };

      if (progress.totalAnswered > 0) add('hiragana_origin');
      if (progress.xp >= 100) add('novice');
      if (progress.xp >= 1000) add('warrior');
      if (progress.xp >= 5000) add('venerable');
      if (progress.xp >= 10000) add('grand_shogun');
      if (progress.level >= 1000) add('zenith');

      if (weakItems.length === 0 && progress.totalAnswered > 10) {
        add('purifier');
      }

      // Badge kelulusan Ujian N5 (合/優/満) dari rekor ujian tersimpan.
      n5BadgesFor(progress.n5Exam).forEach(add);
      if (progress.totalAnswered >= 50) { add('kanji_slayer'); add('kanji_hell'); }
      if (progress.totalAnswered >= 500) add('eagle_eye');
      if (progress.totalAnswered >= 1000) add('master_calligrapher');

      if (progress.maxStreak >= 15) add('undefeated');
      if (progress.maxStreak >= 50) add('godlike');
      if (progress.streak >= 7) add('persistent');
      if (progress.streak >= 30) add('eternal_soul');
      if (progress.streak >= 100) add('consistent');

      const hour = new Date().getHours();
      if (hour >= 23 || hour < 4) add('night_owl');
      if (hour < 7 && hour >= 4) add('early_bird');

      return next;
    });
  }, [progress.totalAnswered, progress.xp, progress.maxStreak, progress.level, progress.streak, weakItems.length, progress.n5Exam]);

  useEffect(() => {
    checkAchievements();
  }, [checkAchievements]);

  const addXp = useCallback((amount) => {
    setProgress(prev => {
      const today = getLocalDateString();
      let newStreak = prev.streak || 0;
      let newMaxStreak = prev.maxStreak || 0;

      if (prev.lastActiveDate !== today) {
        const lastDateParts = prev.lastActiveDate.split('-');
        const lastDate = new Date(lastDateParts[0], lastDateParts[1] - 1, lastDateParts[2]);
        const currentDateParts = today.split('-');
        const currentDate = new Date(currentDateParts[0], currentDateParts[1] - 1, currentDateParts[2]);

        const diffTime = currentDate.getTime() - lastDate.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 1) {
          newStreak += 1;
        } else if (diffDays > 1) {
          newStreak = 1;
        }

        if (newStreak > newMaxStreak) {
          newMaxStreak = newStreak;
        }
      } else if (prev.streak === 0) {
        newStreak = 1;
        newMaxStreak = Math.max(1, newMaxStreak);
      }

      // Bonus streak: +5% XP saat streak aktif (lihat streak.js).
      // Dihitung dari streak HASIL update hari ini → jawaban pertama yang
      // menyalakan streak pun langsung dapat bonus; streak 0 → apa adanya.
      const gained = applyStreakBonus(amount, { streak: newStreak });
      const newXp = (prev.xp || 0) + gained;
      const newLevel = Math.min(Math.floor(newXp / 100) + 1, 1000);

      return {
        ...prev,
        xp: newXp,
        peakXp: Math.max(prev.peakXp || 0, newXp),
        level: newLevel,
        streak: newStreak,
        maxStreak: newMaxStreak,
        lastActiveDate: today
      };
    });
  }, []);

  const recordAnswer = useCallback((itemId, isCorrect, xpReward = 10, source = 'quiz') => {
    const today = dateKey();
    const week = weekKey();

    // 1. Update Global Stats (+ progres Misi Harian/Mingguan dari aktivitas nyata)
    setProgress(prev => {
      const newTotalAnswered = (prev.totalAnswered || 0) + 1;
      const newTotalCorrect = isCorrect ? (prev.totalCorrect || 0) + 1 : (prev.totalCorrect || 0);
      const newAccuracy = Math.round((newTotalCorrect / newTotalAnswered) * 100);

      let q = ensureToday(prev.quests, today);
      let w = ensureWeek(prev.weekly, week);
      if (isCorrect) {
        q = bumpEvent(q, 'correct', today);
        w = weekBump(w, 'correct', week);
        if (SIDE_SOURCES.includes(source)) q = bumpEvent(q, 'side', today);
      }

      return {
        ...prev,
        totalAnswered: newTotalAnswered,
        totalCorrect: newTotalCorrect,
        accuracy: newAccuracy,
        // Log per tanggal → bisa jawab "minggu ini naik/turun". totalAnswered
        // cuma kumulatif. Disimpan 30 hari terakhir saja biar localStorage kecil.
        dailyLog: bumpDaily(prev.dailyLog, today, isCorrect),
        quests: q,
        weekly: w
      };
    });


    // 2. Update Item SRS
    setItemProgress(prev => {
      const stats = prev[itemId] || {
        correctCount: 0,
        incorrectCount: 0,
        streak: 0,
        lastReviewed: null,
        nextReview: today,
        status: 'unseen'
      };

      let newStreak = isCorrect ? stats.streak + 1 : 0;
      
      // Hitung next review date berdasarkan SRS (Spaced Repetition System) sederhana
      const reviewDate = new Date();
      if (isCorrect) {
          const daysToAdd = Math.min(Math.pow(2, newStreak), SRS_MAX_DAYS);
          reviewDate.setDate(reviewDate.getDate() + daysToAdd);
      } else {
          reviewDate.setDate(reviewDate.getDate() + 1); // besok harus review lagi
      }
      const nextReview = getLocalDateString(reviewDate);

      // Tentukan status
      let status = 'learning';
      if (newStreak >= 3) status = 'mastered';
      else if (newStreak >= 2) status = 'familiar';

      return {
        ...prev,
        [itemId]: {
          correctCount: stats.correctCount + (isCorrect ? 1 : 0),
          incorrectCount: stats.incorrectCount + (!isCorrect ? 1 : 0),
          streak: newStreak,
          lastReviewed: today,
          nextReview: nextReview,
          status: status
        }
      };
    });
    
    if (isCorrect) {
       addXp(xpReward);
    }
  }, [addXp]);

  const forceMasterItem = useCallback((itemId) => {
     const today = getLocalDateString();
     setItemProgress(prev => {
        const current = prev[itemId];
        if (current?.status === 'mastered') {
          return {
            ...prev,
            [itemId]: {
              correctCount: current.correctCount || 0,
              incorrectCount: current.incorrectCount || 0,
              streak: 0,
              lastReviewed: today,
              nextReview: today,
              status: 'learning'
            }
          };
        }
        return {
          ...prev,
          [itemId]: {
            correctCount: (current?.correctCount || 0) + 3,
            incorrectCount: current?.incorrectCount || 0,
            streak: 3,
            lastReviewed: today,
            nextReview: getLocalDateString(new Date(Date.now() + 86400000 * 8)),
            status: 'mastered'
          }
        };
     });
  }, []);

  const completeQuiz = useCallback((isWin, difficulty, chapter, wrongCount = 0, totalQuestions = 0) => {
    const today = dateKey();
    const week = weekKey();
    setProgress(prev => {
      const newMatchesPlayed = (prev.matchesPlayed || 0) + 1;
      const oldWR = prev.weightedWinRate || 0;
      let newWR = oldWR;

      const difficultyMult = DIFFICULTY_MAP[difficulty] || 1.0;
      const chapterMult = 1 + (chapter - 1) * 0.05;
      const factor = difficultyMult * chapterMult;

      if (newMatchesPlayed === 1) {
        newWR = isWin ? 100 : 0;
      } else if (isWin) {
        newWR = oldWR + (100 - oldWR) * WIN_GAIN_RATE * factor;
      } else {
        // Kalah: penalti proporsional jumlah salah
        const wrongRatio = totalQuestions > 0 ? (wrongCount / totalQuestions) : 1;
        newWR = oldWR - (oldWR * LOSS_RATE * wrongRatio * factor);
      }

      // Hybrid: tiap jawaban salah tetap memotong WR, walau sesinya menang
      if (isWin && wrongCount > 0) {
        const wrongCut = Math.min(0.25, PER_WRONG_RATE * wrongCount * factor);
        newWR -= newWR * wrongCut;
      }

      const finalWR = Math.max(0, Math.min(100, newWR));

      // Reward medaru: +2 per jawaban benar
      const correctCount = Math.max(0, totalQuestions - wrongCount);
      const medaruGained = correctCount * MEDARU_PER_CORRECT;

      return {
        ...prev,
        matchesPlayed: newMatchesPlayed,
        weightedWinRate: finalWR,
        medaru: (prev.medaru || 0) + medaruGained,
        quests: bumpEvent(ensureToday(prev.quests, today), 'session', today),
        weekly: weekBump(ensureWeek(prev.weekly, week), 'session', week)
      };
    });
  }, []);

  // Rekor Ujian N5 (sertifikat & badge kelulusan). Dipanggil sekali saat ujian selesai.
  const recordN5Exam = useCallback((result) => {
    setProgress(prev => ({
      ...prev,
      n5Exam: mergeExamRecord(prev.n5Exam || emptyExamRecord(), result),
    }));
  }, []);

  // Penalti XP (Death Quiz): kurangi XP, clamp di 0, hitung ulang level.
  // Sengaja TIDAK lewat addXp — addXp kena bonus streak & logika streak harian.
  // Return nominal yang BENAR-BENAR terpotong (dibaca dari ref sebelum setter).
  const loseXp = useCallback((amount) => {
    const loss = Number(amount) || 0;
    if (loss <= 0) return 0;
    const applied = Math.min(progressRef.current?.xp || 0, loss);
    setProgress(prev => {
      const cur = prev.xp || 0;
      const newXp = Math.max(0, cur - loss);
      const newLevel = Math.min(Math.floor(newXp / 100) + 1, 1000);
      return { ...prev, xp: newXp, level: newLevel };
    });
    return applied;
  }, []);

  // Hadiah medaru (Death Quiz): tambah saldo. Return nominal yang benar-benar ditambah.
  const gainMedaru = useCallback((amount) => {
    const gain = Number(amount) || 0;
    if (gain <= 0) return 0;
    setProgress(prev => ({ ...prev, medaru: (prev.medaru || 0) + gain }));
    return gain;
  }, []);

  // Klaim reward Misi Harian. Atomic: tandai claimed + kasih XP/medaru dalam satu
  // update, jadi klik dobel tidak mungkin dobel-bayar. Return { ok, xp, medaru }.
  // XP dihitung pakai applyStreakBonus (konsisten dengan addXp) tapi TIDAK
  // menyentuh streak harian — klaim bukan "aktivitas belajar".
  const claimQuest = useCallback((id) => {
    const def = questDef(id);
    if (!def) return { ok: false, reason: 'invalid' };
    const today = dateKey();
    if (!canClaim(progressRef.current?.quests, id, today)) return { ok: false, reason: 'locked' };

    setProgress(prev => {
      const base = ensureToday(prev.quests, today);
      if (!canClaim(base, id, today)) return prev; // guard di dalam updater
      const xpGain = applyStreakBonus(def.xp, { streak: prev.streak || 0 });
      const newXp = (prev.xp || 0) + xpGain;
      return {
        ...prev,
        quests: markClaimed(base, id, today),
        xp: newXp,
        peakXp: Math.max(prev.peakXp || 0, newXp),
        level: Math.min(Math.floor(newXp / 100) + 1, 1000),
        medaru: (prev.medaru || 0) + def.medaru,
      };
    });
    return { ok: true, xp: def.xp, medaru: def.medaru };
  }, []);

  // Klaim reward Misi Mingguan 週課. Atomic, sama seperti claimQuest.
  const claimWeeklyQuest = useCallback((id) => {
    const def = weeklyQuestDef(id);
    if (!def) return { ok: false, reason: 'invalid' };
    const week = weekKey();
    if (!canClaimWeek(progressRef.current?.weekly, id, week)) return { ok: false, reason: 'locked' };

    setProgress(prev => {
      const base = ensureWeek(prev.weekly, week);
      if (!canClaimWeek(base, id, week)) return prev;
      const xpGain = applyStreakBonus(def.xp, { streak: prev.streak || 0 });
      const newXp = (prev.xp || 0) + xpGain;
      return {
        ...prev,
        weekly: markWeekClaimed(base, id, week),
        xp: newXp,
        peakXp: Math.max(prev.peakXp || 0, newXp),
        level: Math.min(Math.floor(newXp / 100) + 1, 1000),
        medaru: (prev.medaru || 0) + def.medaru,
      };
    });
    return { ok: true, xp: def.xp, medaru: def.medaru };
  }, []);

  // Belanja medaru. Return true kalau cukup & berhasil, false kalau saldo kurang.
  const spendMedaru = useCallback((amount) => {
    const balance = progressRef.current?.medaru || 0;
    if (balance < amount) return false;
    setProgress(prev => {
      const bal = prev.medaru || 0;
      if (bal < amount) return prev; // guard: jangan sampai minus
      return { ...prev, medaru: bal - amount };
    });
    return true;
  }, []);

  // Beli barang konsumsi. Return: 'bought' | 'poor' | 'invalid'.
  const buyItem = useCallback((itemId, qty = 1) => {
    const item = getItem(itemId);
    if (!item || qty <= 0) return 'invalid';
    const total = item.price * qty;
    const balance = progressRef.current?.medaru || 0;
    if (balance < total) return 'poor';
    setProgress(prev => {
      const bal = prev.medaru || 0;
      if (bal < total) return prev;
      return { ...prev, medaru: bal - total, ownedItems: addItem(prev.ownedItems, itemId, qty) };
    });
    return 'bought';
  }, []);

  // Pakai barang (kurangi 1). Return: 'used' | 'empty' | 'invalid'.
  const consumeItem = useCallback((itemId) => {
    const item = getItem(itemId);
    if (!item) return 'invalid';
    const have = progressRef.current?.ownedItems?.[itemId] || 0;
    if (have <= 0) return 'empty';
    setProgress(prev => {
      const now = prev.ownedItems?.[itemId] || 0;
      if (now <= 0) return prev;
      return { ...prev, ownedItems: removeItem(prev.ownedItems, itemId) };
    });
    return 'used';
  }, []);

  // ON/OFF pack. Return true kalau sekarang aktif.
  const togglePack = useCallback((packId) => {
    let nowActive = false;
    setProgress(prev => {
      const ownedNow = prev.ownedPacks || [];
      if (!ownedNow.includes(packId)) return prev;
      const willActivate = prev.activePack !== packId;
      nowActive = willActivate;
      return { ...prev, activePack: willActivate ? packId : null };
    });
    return nowActive;
  }, []);

  // ── 多元 LAPIS 2: beli dunia (franchise) di 物販. Atomic: cek → potong → set.
  // Return { ok, reason } — 'invalid' | 'soon' | 'level' | 'owned' | 'poor' | 'bought'.
  // BELI = AUTO-EQUIP: dunia yang baru dibeli langsung jadi dunia aktif (dilukis
  // ke kanvas). Ini yang bikin "beli dunia → warnanya langsung berubah" terasa
  // (keputusan pemilik proyek). Dunia 'soon' (teaser) tak bisa dibeli.
  const buyFranchise = useCallback((id) => {
    const f = franchiseById(id);
    if (!f) return { ok: false, reason: 'invalid' };
    if (f.status === 'soon') return { ok: false, reason: 'soon' };
    const cur = progressRef.current || {};
    if ((cur.ownedFranchises || []).includes(id)) return { ok: false, reason: 'owned' };
    if ((Number(cur.level) || 0) < 150) return { ok: false, reason: 'level' };
    if ((Number(cur.medaru) || 0) < f.price) return { ok: false, reason: 'poor' };
    setProgress(prev => {
      if (!canBuyFranchise(prev, id)) return prev; // guard di dalam updater
      const withFr = addFranchise(prev, id);
      return {
        ...withFr,
        medaru: (prev.medaru || 0) - f.price,
        activeFranchise: id, // AUTO-EQUIP: beli → langsung aktif
      };
    });
    return { ok: true, reason: 'bought' };
  }, []);

  // Aktifkan dunia (equip). Hanya bila dimiliki.
  const equipFranchise = useCallback((id) => {
    setProgress(prev => equipFranchiseState(prev, id));
  }, []);

  // 電脳 — pasang/lepas KOSMETIK (frame / hud). Satu aktif per jenis.
  // Mengembalikan jenis yang berubah, atau null kalau id tak dikenal.
  const equipCosmetic = useCallback((id) => {
    const c = getCosmetic(id);
    if (!c) return null;
    const slot = c.kind === COSMETIC_KIND.HUD ? 'activeHud' : 'activeFrame';
    setProgress(prev => {
      if (!(prev.ownedCosmetics || []).includes(id)) return prev;
      return { ...prev, [slot]: prev[slot] === id ? null : id };
    });
    return slot;
  }, []);

  // ── 多元 LAPIS 3: gacha karakter (クレーンゲーム). Return { ok, isNew }.
  const pullCharacter = useCallback((id) => {
    const cur = progressRef.current || {};
    if ((cur.ownedCharacters || {})[id]) return { ok: false, isNew: false };
    setProgress(prev => {
      const owned = prev.ownedCharacters || {};
      if (owned[id]) return prev;
      return { ...prev, ownedCharacters: { ...owned, [id]: { obtainedAt: getLocalDateString() } } };
    });
    return { ok: true, isNew: true };
  }, []);

  // 推し: pilih karakter favorit (harus dimiliki). id kosong → lepas 推し.
  const setOshi = useCallback((id) => {
    setProgress(prev => {
      if (!id) return { ...prev, oshiId: null };
      if (!(prev.ownedCharacters || {})[id]) return prev; // hanya karakter yang dimiliki
      return { ...prev, oshiId: id };
    });
  }, []);

  // Karakter yang dimiliki (untuk halaman koleksi & 推し).
  const ownedCharacterList = useCallback(
    () => Object.keys(progressRef.current?.ownedCharacters || {}),
    [],
  );

  // Kolam karakter untuk クレーンゲーム = karakter dari franchise yang DIMILIKI.
  const characterPool = useCallback(
    () => (progressRef.current?.ownedFranchises || []).flatMap((fid) => charactersOf(fid)),
    [],
  );

  // Undian gacha. count = 1 atau 10. `era` = era aktif → pool SADAR-ERA
  // (keputusan pemilik: tiap tema cuma bisa menang pack miliknya + pack dasar).
  // Tanpa era → semua pack (perilaku lama, kompatibel).
  // Era 電脳 → yang keluar KOSMETIK (ハック = Skin HUD / Frame ID), bukan pack.
  // Return { ok, results:[{id,isNew}], refunded, kind }.
  const rollGacha = useCallback((count = 1, era = null) => {
    const price = count >= 10 ? GACHA_PRICE_10X : GACHA_PRICE_1X;
    const balance = progressRef.current?.medaru || 0;
    if (balance < price) return { ok: false, reason: 'poor', results: [], refunded: 0, kind: 'pack' };

    // 電脳: pool KOSMETIK. Era lain: pool pack (sadar-era).
    const cosmeticIds = cosmeticIdsForEra(era);
    const isCosmetic = cosmeticIds.length > 0;
    const poolIds = isCosmetic ? cosmeticIds : packIdsForEra(era);
    const ownedKey = isCosmetic ? 'ownedCosmetics' : 'ownedPacks';
    const ownedNow = progressRef.current?.[ownedKey] || [];
    const seen = new Set(ownedNow);
    const results = [];
    for (let i = 0; i < count; i++) {
      const id = isCosmetic ? rollCosmeticId(Math.random, poolIds) : rollPackId(Math.random, poolIds);
      if (!id) break;
      const isNew = !seen.has(id);
      results.push({ id, isNew });
      seen.add(id);
    }
    const refunded = results.filter((r) => !r.isNew).length * DUPLICATE_REFUND;

    setProgress(prev => {
      const bal = prev.medaru || 0;
      if (bal < price) return prev;
      const merged = [...(prev[ownedKey] || [])];
      results.forEach((r) => { if (!merged.includes(r.id)) merged.push(r.id); });
      return { ...prev, medaru: bal - price + refunded, [ownedKey]: merged };
    });

    return { ok: true, results, refunded, kind: isCosmetic ? 'cosmetic' : 'pack' };
  }, []);

  const unlockAchievement = useCallback((id) => {
    if (!ACHIEVEMENT_META[id]) return;   // tolak ID hantu
    setAchievements((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  // Tandai tutorial satu halaman sudah dibaca (untuk badge "baru"). Immutable.
  const markTutorialSeen = useCallback((pathname) => {
    setProgress(prev => ({
      ...prev,
      tutorialSeen: markSeen(prev.tutorialSeen, pathname),
    }));
  }, []);

  // Tandai cinematic perkenalan era sudah dilihat (auto-play sekali saja).
  // Immutable + idempoten, sama seperti markTutorialSeen di atas.
  const markCinematicSeen = useCallback((id) => {
    setProgress(prev => ({
      ...prev,
      cinematicsSeen: markCine(prev.cinematicsSeen, id),
    }));
  }, []);

  // Sembunyikan / tampilkan kembali tombol Tutorial mengapung (persist).
  const setTutorialHidden = useCallback((hidden) => {
    setProgress(prev => ({ ...prev, tutorialHidden: ensureTutorialHidden(hidden) }));
  }, []);

  // Profil publik 訪問 — sakelar opt-in (default mati). Satu jalur menulis;
  // nilainya dikirim ke server sebagai `is_public` lewat bundleToProfile.
  const setPublicProfile = useCallback((on) => {
    setProgress(prev => ({ ...prev, publicProfile: Boolean(on) }));
  }, []);

  // Profil LENGKAP 訪問 — sakelar opt-in TERPISAH (default mati). Dikirim ke
  // server sebagai `is_full_public`; membuka statistik rinci + sertifikat N5
  // (docs/public-profile-full.md §5).
  const setPublicProfileFull = useCallback((on) => {
    setProgress(prev => ({ ...prev, publicProfileFull: Boolean(on) }));
  }, []);

  const resetProgress = useCallback(() => {
    localStorage.removeItem('user_progress_v2');
    localStorage.removeItem('item_progress_v2');
    localStorage.removeItem('achievements_unlocked_v2');
    localStorage.removeItem('selected_badges');
    localStorage.removeItem(WRITE_GATE_KEY);
    localStorage.removeItem(GOGO_KEY);
    localStorage.removeItem(MEIJI_SETTINGS_KEY);
    localStorage.removeItem(COMPANION_KEY);
    setProgress(DEFAULT_PROGRESS);
    setItemProgress(DEFAULT_ITEM_PROGRESS);
    setAchievements(DEFAULT_ACHIEVEMENTS);
    setSelectedBadges([]);
  }, []);

  return (
    <UserStatsContext.Provider value={{ progress, username, setUsername, addXp, loseXp, gainMedaru, claimQuest, claimWeeklyQuest, completeQuiz, recordN5Exam, spendMedaru, buyItem, consumeItem, togglePack, rollGacha, buyFranchise, equipFranchise, equipCosmetic, pullCharacter, setOshi, ownedCharacterList, characterPool, markTutorialSeen, setTutorialHidden, markCinematicSeen, setPublicProfile, setPublicProfileFull, resetProgress }}>
      <ItemProgressContext.Provider value={{ itemProgress, weakItems, recordAnswer, forceMasterItem }}>
        <AchievementsContext.Provider value={{ achievements, selectedBadges, setSelectedBadges, ACHIEVEMENT_META, unlockAchievement }}>
          {children}
        </AchievementsContext.Provider>
      </ItemProgressContext.Provider>
    </UserStatsContext.Provider>
  );
};
