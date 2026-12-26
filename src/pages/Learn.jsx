import { useState } from "react";
import { motion } from "motion/react";
import { useNavigate } from "react-router-dom";
import hiraganaData from "../data/hiragana.json";
import katakanaData from "../data/katakana.json";
import katakanaSpecial from "../data/katakanaSpecial.json";
import kotobaData from "../data/kotoba.json";
import grammarData from "../data/grammar.json";
import kanjiData from "../data/kanji.json";
import curriculumData from "../data/curriculum.json";
import { useItemProgress } from "../features/progress/ProgressContext";
import { Flashcard } from "../features/learn/Flashcard";
import { Button } from "../components/ui/Button";
import { useLanguage } from "../context/LanguageContext";
import { categoryTranslations } from "../utils/translations";
import { Search } from "lucide-react";
import { KanaTypeToggle } from "../components/KanaTypeToggle";
import { PoemReader } from "../features/learn/PoemReader";
import { EraPaper } from "../components/EraPaper";
import { decorateKotobaItems } from "../features/quiz/kotobaReading";
import kotobaKanjiData from "../data/kotobaKanji.json";
import { goBackOr } from "../features/profile/backNav";

export function Learn() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { itemProgress, forceMasterItem } = useItemProgress();
  const [activeKanaType, setActiveKanaType] = useState('hiragana');
  const [selectedRow, setSelectedRow] = useState(null);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeKanaSubtype, setActiveKanaSubtype] = useState('all');

  // Kotoba ditulis dengan kanji asli + furigana di kartu (bukan kana murni).
  const activeData = activeKanaType === 'hiragana'
    ? hiraganaData
    : activeKanaType === 'katakana'
      ? katakanaData
      : activeKanaType === 'kanji'
        ? kanjiData
        : activeKanaType === 'grammar'
          ? grammarData
          : decorateKotobaItems(kotobaData, kotobaKanjiData);

  const filteredData = activeData.filter(item => {
    if (activeKanaType !== 'hiragana' && activeKanaType !== 'katakana') return true;
    if (activeKanaSubtype === 'all') return true;
    return item.type === activeKanaSubtype;
  });

  const rows = (activeKanaType === 'kotoba' || activeKanaType === 'grammar' || activeKanaType === 'kanji')
    ? [...new Set(filteredData.map(kana => kana.category))]
    : [...new Set(filteredData.map(kana => kana.row))];

  const filteredRows = rows.filter(row => {
    if (!searchTerm) return true;
    const translatedName = language === 'id' && categoryTranslations[row] ? categoryTranslations[row] : row;
    const term = searchTerm.toLowerCase();
    return row.toLowerCase().includes(term) || translatedName.toLowerCase().includes(term);
  });

  const handleKanaTypeChange = (type) => {
    setActiveKanaType(type);
    setSelectedRow(null);
    setCurrentCardIndex(0);
    setSearchTerm('');
    setActiveKanaSubtype('all');
  };

  const handleRowSelect = (row) => {
    setSelectedRow(row);
    setCurrentCardIndex(0);
  };

  const handleToggleMastery = (kanaId) => {
    forceMasterItem(kanaId);
  };

  // ── Row Selection View ────────────────────────────────────────────────────────
  if (!selectedRow) {
    return (
      <div className="relative max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-16 min-h-screen">
        <EraPaper />
        <button 
          onClick={() => goBackOr(navigate, "/")}
          className="text-[10px] uppercase tracking-[0.3em] font-bold text-sumi/60 hover:text-shu transition-colors flex items-center gap-2 mb-6 group relative z-20"
        >
          <span className="group-hover:-translate-x-1 transition-transform">←</span> {language === 'id' ? 'Kembali' : 'Back'}
        </button>
        <header className="mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-seigaiha opacity-[0.05] pointer-events-none transform translate-x-1/4 -translate-y-1/4"></div>
          <h1 className="text-4xl sm:text-7xl md:text-8xl font-serif font-black text-sumi tracking-tighter relative z-10">
            {language === 'id' ? 'Belajar' : 'Learn'} <span className="text-shu">
              {activeKanaType === 'hiragana' ? 'Hiragana'
                : activeKanaType === 'katakana' ? 'Katakana'
                : activeKanaType === 'kanji' ? '漢字 Kanji'
                : activeKanaType === 'grammar' ? 'Grammar'
                : activeKanaType === 'kurikulum' ? 'Kurikulum MNN'
                : activeKanaType === 'poem' ? (language === 'id' ? 'Puisi 詩' : 'Poems 詩')
                : 'Kotoba'}
            </span>
          </h1>
          <p className="text-xs font-bold tracking-[0.2em] sm:tracking-[0.3em] uppercase text-sumi/60 mt-4 sm:mt-6 relative z-10">
            {language === 'id' ? 'Pilih kategori untuk mulai belajar' : 'Select a row to begin your study session'}
          </p>
        </header>

        <KanaTypeToggle
          active={activeKanaType}
          onChange={handleKanaTypeChange}
          extraTabs={[{ id: 'poem', label: language === 'id' ? 'Puisi' : 'Poems', jp: '詩' }]}
        />

        {/* Kana Subtype Filter */}
        {['hiragana', 'katakana'].includes(activeKanaType) && (
          <div className="flex gap-2 sm:gap-4 mb-8 overflow-x-auto no-scrollbar pb-2">
            {[
              { id: 'all', label: language === 'id' ? 'Semua' : 'All' },
              { id: 'seion', label: 'Seion (Basic)' },
              { id: 'dakuon', label: 'Dakuon (゛)' },
              { id: 'handakuon', label: 'Handakuon (゜)' },
              { id: 'yoon', label: 'Yoon (ゃゅょ)' },
              // v3.0: bunyi serapan hanya ada di katakana (ファ/ティ/ヴ/シェ…).
              // Tidak dirender di hiragana — bukan disabled, biar tidak memancing
              // "kok tombolnya kosong".
              ...(activeKanaType === 'katakana'
                ? [{ id: 'modern', label: language === 'id' ? 'Modern (serapan)' : 'Modern (loanwords)' }]
                : [])
            ].map(type => (
              <button
                key={type.id}
                onClick={() => { setActiveKanaSubtype(type.id); setSelectedRow(null); }}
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

        {activeKanaType === 'poem' ? (
          <PoemReader />
        ) : activeKanaType === 'kurikulum' ? (
                  <div className="flex flex-col gap-4 sm:gap-6">
                    {curriculumData.chapters.map(chapter => (
                      <motion.div
                        key={chapter.chapter}
                        whileHover={{ x: 4 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => navigate(`/kurikulum/${chapter.chapter}`)}
                        className="bg-kinari border-[3px] border-sumi shadow-[6px_6px_0_0_rgba(var(--sumi-val),1)] hover:shadow-[2px_2px_0_0_rgba(var(--sumi-val),1)] transition-all cursor-pointer p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between relative overflow-hidden group gap-4"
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
                          <p className="text-[11px] font-serif text-sumi/45 italic">
                            {chapter.conversation.title}
                          </p>
                        </div>
                        <div className="relative z-10 text-[10px] font-bold tracking-widest uppercase text-sumi/40 group-hover:text-ai transition-colors whitespace-nowrap text-left sm:text-right mt-4 sm:mt-0">
                          {chapter.bunpou.filter(b => b.source !== 'reibun').length} {language === 'id' ? 'Pola' : 'Patterns'} • {chapter.kotoba.length} {language === 'id' ? 'Kata' : 'Words'}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
          <>
            {/* Search Bar */}
            <div className="mb-8 max-w-md relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-sumi/40">
            <Search size={20} />
          </div>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={language === 'id' ? "Cari kategori (misal: Kerja, Waktu)..." : "Search categories..."}
            className="w-full bg-kinari-light border-[3px] border-sumi/20 focus:border-sumi py-3 pl-12 pr-4 text-sumi font-medium shadow-[4px_4px_0_0_rgba(26,26,26,0.05)] focus:shadow-[4px_4px_0_0_rgba(26,26,26,1)] transition-all outline-none rounded-none placeholder:text-sumi/40"
          />
        </div>

        {filteredRows.length === 0 && (
          <div className="py-12 text-center text-sumi/60 font-bold uppercase tracking-widest text-sm">
            {language === 'id' ? 'Kategori tidak ditemukan.' : 'No categories found.'}
          </div>
        )}

        {/* v3.0: ッ (sokuon) & ー (chōon) bukan suku kata → tidak masuk kuis romaji,
            jadi tidak ada di katakana.json. Ditampilkan di sini sebagai penjelasan
            supaya pemain tetap belajar konsepnya. */}
        {(activeKanaType === 'katakana') && (
          <div className="mb-6 border-[2px] border-sumi/25 bg-kinari-light p-5">
            <p className="mb-3 font-sans text-[0.65rem] font-bold uppercase tracking-[0.3em] text-renga">
              {language === 'id' ? 'Bukan suku kata' : 'Not a syllable'}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:gap-8">
              {katakanaSpecial.map((s) => (
                <div key={s.id} className="flex items-start gap-3">
                  <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center border-[2px] border-sumi bg-sumi font-serif text-2xl text-kinari-light">
                    {s.char}
                  </span>
                  <p className="max-w-xs font-sans text-xs leading-relaxed text-sumi/70">
                    {language === 'id' ? s.note_id : s.note_en}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4 sm:gap-6">
          {filteredRows.map(row => {
            const rowItems = (activeKanaType === 'kotoba' || activeKanaType === 'grammar' || activeKanaType === 'kanji')
              ? activeData.filter(k => k.category === row)
              : filteredData.filter(k => k.row === row);
            const masteredCount = rowItems.filter(k => itemProgress[k.id]?.status === 'mastered').length;
            const progress = (masteredCount / rowItems.length) * 100;
            
            return (
              <motion.div
                key={row}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleRowSelect(row)}
                className="bg-kinari border-[3px] border-sumi shadow-[6px_6px_0_0_rgba(var(--sumi-val),1)] hover:shadow-[2px_2px_0_0_rgba(var(--sumi-val),1)] transition-all cursor-pointer p-8 flex flex-col relative overflow-hidden group min-h-[200px]"
              >
                <div className="absolute inset-0 bg-seigaiha opacity-[0.03] group-hover:opacity-10 transition-opacity"></div>
                <div className="relative z-10 flex items-start justify-between w-full mb-8">
                  <h2 className="text-3xl font-serif text-sumi capitalize font-bold leading-tight">
                    {(activeKanaType === 'kotoba' || activeKanaType === 'grammar' || activeKanaType === 'kanji') 
                      ? (language === 'id' && categoryTranslations[row] ? categoryTranslations[row] : row) 
                      : `${row} 行`}
                  </h2>
                  <div className="text-[10px] uppercase font-bold tracking-[0.2em] text-sumi/50 bg-kinari-light border-2 border-sumi/20 px-2 py-1 shrink-0 ml-4">
                    {rowItems.length} {language === 'id' 
                      ? (activeKanaType === 'grammar' ? 'Soal' : activeKanaType === 'kanji' ? 'Kanji' : activeKanaType === 'kotoba' ? 'Kata' : 'Huruf') 
                      : (activeKanaType === 'grammar' ? 'Rules' : activeKanaType === 'kanji' ? 'Kanji' : activeKanaType === 'kotoba' ? 'Words' : 'Char')}
                  </div>
                </div>
                
                <div className="relative z-10 mt-auto w-full">
                   <div className="flex justify-between items-end mb-2">
                     <span className="text-[9px] uppercase tracking-[0.2em] text-sumi/60 font-bold">
                       {language === 'id' ? 'Progres' : 'Mastery'}
                     </span>
                     <span className="text-[10px] font-bold text-sumi font-serif">{masteredCount}/{rowItems.length}</span>
                   </div>
                   <div className="w-full h-[4px] bg-sumi/10">
                     <div className="h-full bg-ai transition-all duration-500" style={{ width: `${progress}%` }}></div>
                   </div>
                </div>
              </motion.div>
            );
          })}
        </div>
          </>
        )}
      </div>
    );
  }

  // ── Flashcard View ────────────────────────────────────────────────────────────
  const isKurikulum = activeKanaType === 'kurikulum';
  let rowKana = [];
  if (isKurikulum && selectedRow) {
    // Kartu bab dari curriculum.json. 語彙 di sana bentuknya {w,k,m} (dari buku),
    // bukan item kotoba.json yang punya id. Jadi dipetakan ke bentuk kartu:
    // depan = bentuk kanji/kana, belakang = arti Indonesia.
    const chapter = curriculumData.chapters.find(c => c.chapter === selectedRow);
    rowKana = (chapter?.kotoba || []).map((w, i) => ({
      id: `mnn_c${selectedRow}_${i}`,
      char: w.k || w.w,
      romaji: w.k ? w.w : '',
      meaning: w.en,
      meaning_id: w.m,
      type: 'kotoba',
    }));
  } else {
    rowKana = (activeKanaType === 'kotoba' || activeKanaType === 'grammar' || activeKanaType === 'kanji')
      ? activeData.filter(k => k.category === selectedRow)
      : activeData.filter(k => k.row === selectedRow && (activeKanaSubtype === 'all' || k.type === activeKanaSubtype));
  }
  
  const currentKana = rowKana[currentCardIndex];
  const isMastered = itemProgress[currentKana?.id]?.status === 'mastered';

  const handleNext = () => {
    if (currentCardIndex < rowKana.length - 1) setCurrentCardIndex(prev => prev + 1);
  };

  const handlePrev = () => {
    if (currentCardIndex > 0) setCurrentCardIndex(prev => prev - 1);
  };

  return (
    <div className="relative max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-16 min-h-screen flex flex-col">
      <EraPaper />
      <header className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-6 mb-12 border-b-[4px] border-sumi pb-6 relative">
        <div className="absolute top-0 right-0 w-32 h-32 bg-asanoha opacity-10 pointer-events-none transform translate-x-1/4 -translate-y-1/4"></div>
        <div className="relative z-10">
          <button 
            onClick={() => setSelectedRow(null)}
            className="text-[10px] uppercase tracking-[0.3em] font-bold text-sumi/60 hover:text-shu transition-colors flex items-center gap-2 mb-4 group"
          >
            <span className="group-hover:-translate-x-1 transition-transform">←</span> {language === 'id' ? 'Kembali ke Kategori' : 'Back to Rows'}
          </button>
          <h1 className="text-4xl sm:text-5xl font-serif font-black text-sumi capitalize flex items-center gap-4">
            {isKurikulum ? `${language === 'id' ? 'Bab' : 'Chapter'} ${selectedRow}` : ((language === 'id' && categoryTranslations[selectedRow]) ? categoryTranslations[selectedRow] : selectedRow)}{' '}
            {(!isKurikulum && activeKanaType !== 'kotoba' && activeKanaType !== 'grammar' && activeKanaType !== 'kanji') ? 'Row' : ''}{' '}
            {(!isKurikulum && activeKanaType !== 'kotoba' && activeKanaType !== 'grammar' && activeKanaType !== 'kanji') && <span className="text-xl sm:text-2xl text-sumi/40 font-normal">({selectedRow}行)</span>}
          </h1>
        </div>
        <div className="text-sm font-bold tracking-[0.3em] text-sumi bg-kinari border-[3px] border-sumi px-6 py-2 shadow-[4px_4px_0_0_rgba(var(--sumi-val),1)] relative z-10">
          <span className="text-ai">{currentCardIndex + 1}</span> / {rowKana.length}
        </div>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center pb-12 sm:pb-20 w-full max-w-4xl mx-auto">
        <Flashcard 
          key={currentKana.id}
          kana={currentKana}
          isMastered={isMastered}
          onToggleMastery={() => handleToggleMastery(currentKana.id)}
        />
        
        <div className="flex items-center gap-6 sm:gap-12 mt-12 sm:mt-20 w-full justify-center">
          <Button 
            onClick={handlePrev} 
            disabled={currentCardIndex === 0}
            className={`w-32 sm:w-40 border-[3px] border-sumi bg-kinari text-sumi font-bold uppercase tracking-widest text-[10px] sm:text-xs shadow-[4px_4px_0_0_rgba(var(--sumi-val),1)] rounded-none ${currentCardIndex === 0 ? 'opacity-30 cursor-not-allowed shadow-none hover:translate-x-0 hover:translate-y-0 hover:shadow-none' : 'hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_rgba(var(--sumi-val),1)]'}`}
          >
            Previous
          </Button>
          
          <Button 
            onClick={handleNext}
            disabled={currentCardIndex === rowKana.length - 1}
            className={`w-32 sm:w-40 border-[3px] border-sumi bg-ai text-kinari-light font-bold uppercase tracking-widest text-[10px] sm:text-xs shadow-[4px_4px_0_0_rgba(var(--sumi-val),1)] rounded-none ${currentCardIndex === rowKana.length - 1 ? 'opacity-30 cursor-not-allowed shadow-none hover:translate-x-0 hover:translate-y-0 hover:shadow-none' : 'hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_rgba(var(--sumi-val),1)]'}`}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
