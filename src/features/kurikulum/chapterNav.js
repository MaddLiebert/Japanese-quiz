// chapterNav.js — cari bab sebelum / sesudah bab yang sedang dibuka.
//
// Kenapa modul terpisah: halaman baca butuh tombol "lanjut ke bab selanjutnya"
// yang tahu bab berikutnya TANPA mengarang nomor. Kalau nomor bab di data
// berubah (atau ada bab yang belum ditulis), tombolnya harus ikut menyesuaikan
// — bukan lompat ke nomor yang belum ada.
//
// Aturan:
//   1. Bab berikutnya dicari berdasarkan `chapter` (nomor), bukan urutan array.
//      Jadi kalau suatu saat ada bab yang dihapus/ditambah, hasilnya tetap benar.
//   2. Tidak ada bab berikutnya → null (pemanggil wajib tidak merender tombol).
//      Tombol mati lebih buruk daripada tidak ada tombol.

/**
 * Bab sesudah `chapterNo`, atau null kalau ini bab terakhir.
 * @param {Array<{chapter:number}>} chapters
 * @param {number} chapterNo
 * @returns {{chapter:number}|null}
 */
export function nextChapterOf(chapters, chapterNo) {
  if (!Array.isArray(chapters) || typeof chapterNo !== 'number') return null;
  return chapters.find((c) => c && c.chapter === chapterNo + 1) || null;
}

/**
 * Bab sebelum `chapterNo`, atau null kalau ini bab pertama.
 * @param {Array<{chapter:number}>} chapters
 * @param {number} chapterNo
 * @returns {{chapter:number}|null}
 */
export function prevChapterOf(chapters, chapterNo) {
  if (!Array.isArray(chapters) || typeof chapterNo !== 'number') return null;
  return chapters.find((c) => c && c.chapter === chapterNo - 1) || null;
}

/** Apakah ini bab terakhir kurikulum? */
export function isLastChapter(chapters, chapterNo) {
  return nextChapterOf(chapters, chapterNo) === null;
}
