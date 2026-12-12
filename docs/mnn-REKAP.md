# MNN I — Rekap lengkap 25 bab (bahan implementasi kurikulum)

**Sumber:** `kurikulum mnn/Minna No Nihongo I (main text book).pdf` (331 hal, scan)
**Metode:** PDF tanpa text layer → render 130 DPI → dibaca vision per halaman
**Offset:** pdf page = halaman buku + 22

**Status: 25/25 bab lengkap.** 文型 · 例文 · 会話 sudah terbaca semua.

| Yang sudah | Jumlah |
|---|---|
| 文型 (pola kalimat) | **80** |
| 例文 (contoh kalimat) | **173** |
| 会話 (percakapan) | **25 dialog / 234 baris** |

File detail per kelompok bab:
`mnn-bab-01.md` · `mnn-bab-02-03.md` · `mnn-bab-04-06.md` · `mnn-bab-07-08.md`
`mnn-bab-09-11.md` · `mnn-bab-12-13.md` · `mnn-bab-14-17.md` · `mnn-bab-18-19.md` · `mnn-bab-20-25.md`

---

## Ringkasan 25 bab

| 課 | 会話 | 文型 inti | CD |
|---|---|---|---|
| 1 | 初めまして | わたしは〜です · 〜じゃありません · 〜ですか · 〜も | — |
| 2 | これから お世話に なります | これは〜です · それは〜の〜です · この〜は〜のです | 05 |
| 3 | これを ください | ここは〜です · 〜は あそこです | 09 |
| 4 | そちらは 何時までですか | 今〜時〜分です · 毎朝〜時に起きます · きのう〜ました | 12 |
| 5 | この 電車は 甲子園へ 行きますか | 〜へ行きます · 〜で帰ります · 〜と来ました | 17 |
| 6 | いっしょに 行きませんか | 〜を読みます · 〜で〜を買います · 〜ませんか · 〜ましょう | 21 |
| 7 | いらっしゃい | 〜で〜します · 〜にあげます · 〜にもらいました · もう〜ました | 24 |
| 8 | そろそろ 失礼します | 〜は〜です (na-adj) · 〜は〜いです (i-adj) · 〜な〜です · 〜い〜です | 28 |
| 9 | 残念ですが | 〜が好きです · 〜がわかります · 〜から〜 | 32 |
| 10 | ナンプラー、ありますか | 〜に〜があります · 〜に〜がいます · 〜は〜にあります | 35 |
| 11 | これ、お願いします | 〜が〜つあります · 〜に〜います（期間） | 39 |
| 12 | 祇園祭は どうでしたか | 〜でした · 〜かったです · 〜より〜です · 〜が いちばん〜 | 43 |
| 13 | 別々に お願いします | 〜が欲しいです · 〜たいです · 〜に 行きます（tujuan） | 46 |
| 14 | みどり町まで お願いします | 〜てください · 〜ましょうか · 〜ています | 49 |
| 15 | ご家族は？ | 〜てもいいです · 〜てはいけません · 〜ています（keadaan） | 53 |
| 16 | 使い方を 教えて ください | 〜て、〜て、〜ます · 〜てから · 〜くて、〜 | 56 |
| 17 | どう しましたか | 〜ないでください · 〜なければなりません · 〜なくてもいいです | 60 |
| 18 | 趣味は 何ですか | 〜ことができます · 〜ことです · 〜まえに | 63 |
| 19 | ダイエットは あしたから します | 〜たことがあります · 〜たり〜たり · 〜く なります | 66 |
| 20 | いっしょに 行かない？ | 普通形 (plain form) 全部 | 69 |
| 21 | わたしも そう 思います | 〜と思います · 〜と言いました · 〜でしょう | 72 |
| 22 | どんな 部屋を お探しですか | 〜が作った〜です · 〜ている〜です · 〜た〜を忘れました | 75 |
| 23 | どうやって 行きますか | 〜とき、〜 · 〜と、〜 | 78 |
| 24 | 手伝いに 行きましょうか | 〜てくれました · 〜てもらいました · 〜てあげました | 82 |
| 25 | いろいろ お世話に なりました | 〜たら、〜 · 〜ても、〜 | 85 |

---

## Yang BELUM diambil (dan kenapa)

### 1. 練習A / B / C — tidak diambil, dan menurut gw memang tidak perlu

Contoh nyata 練習A bab 1 (hal. 8): **drill substitusi** —

```
わたし は ＿＿＿ です。
  [わたし / ワンさん] × [マイク・ミラー / かいしゃいん / ちゅうごくじん / いしゃ]
```

Ini mekanis: ganti satu slot, baca ulang. Di app, **mekanisme ini sudah ada** —
kuis kosakata + grammar sudah melakukan substitusi slot dengan opsi. Bikin
練習A terpisah = duplikasi mesin kuis yang sudah jalan.

**Rekomendasi:** jangan tiru 練習A/B/C. Satu blok "練習" yang memakai mesin kuis
yang sudah ada, dengan itemIds dari bab itu.

### 2. 語彙 (kosakata) — BELUM diambil, ini kerja terpisah

Ada di buku kedua (`Translation & Grammatical Notes.pdf`), bukan buku utama.
Sudah dicek sampel bab 1: **46 kata**, tapi baru **13 yang sudah ada di
`kotoba.json`**. Artinya ~33 kata/bab × 25 bab ≈ **800 kata baru** kalau mau
persis buku.

Ini keputusan besar yang harus lu ambil — lihat §Keputusan.

### 3. 問題 (soal) — belum diambil

Ada di akhir tiap bab. Tapi app sudah punya `mondai.json` (87 soal listening
MNN asli) + bank JLPT 127 soal. Nambah 25 set 問題 = duplikasi lagi.

---

## Keputusan yang gw butuh

### K1 — Kosakata: pakai yang ada, atau ikut buku persis?

| Opsi | Isi | Effort | Risiko |
|---|---|---|---|
| **A. Pakai `kotoba.json` yang ada** (rekomendasi) | 876 kata, dipetakan ke 25 bab berdasarkan 文型-nya | Kecil | Urutan kata beda dari buku |
| B. Ikuti buku persis | ~800 kata baru + arti Indonesia, per bab | **Besar** (25 bab × baca 2 halaman scan) | Salah baca → pemain belajar kata salah |
| C. Hybrid | Pakai yang ada + tambah kata buku yang belum ada | Sedang | Perlu dedupe hati-hati |

**Rekomendasi A.** Alasan: `kotoba.json` sudah 876 kata dengan arti Indonesia
terkurasi, dan yang lebih penting — **bank JLPT & fitur lain sudah bergantung
padanya**. Kalau kurikulum pakai set kata berbeda, pemain belajar kata di
kurikulum tapi tidak ketemu di kuis lain.

### K2 — 例文 173 kalimat: dipakai apa adanya, atau jadi soal?

Buku punya 173 例文. Pilihannya:
- **A. Tampilkan sebagai bacaan** di tab 例文 (paling setia ke buku)
- B. Jadi soal pilihan ganda (bank soal nambah 173)
- C. Dua-duanya

**Rekomendasi A + sebagian B.** Tampilkan semua sebagai bacaan, lalu **pilih ~40
yang paling jelas** untuk jadi soal. 173 soal baru sekaligus akan menggeser
distribusi bank yang sudah gw seimbangkan di T7.

### K3 — 会話 25 dialog: audionya bagaimana?

Ini yang paling pelik. Buku punya CD01–CD85. Tapi:
- `public/audio/` cuma punya 87 file (soal listening, bukan 会話 buku)
- 25 会話 **belum ada rekamannya** di repo

| Opsi | Catatan |
|---|---|
| **A. Tanpa audio dulu** (rekomendasi) | Tampilkan teks + furigana. Audio menyusul |
| B. TTS | Bisa, tapi intonasi percakapan TTS jelek untuk belajar |
| C. Rekam sendiri | Paling bagus, butuh produksi |

---

## Rencana implementasi (setelah K1–K3 dijawab)

### Fase 1 — Data
1. Buat `curriculum.json`: 25 bab × {bunpou[], kotoba[], reibun[], conversation{}, mondaiIds[]}
2. Isi `bunpou` dari 80 文型 (map ke `grammar.json` yang ada)
3. Isi `reibun` dari 173 例文 (sudah ada teksnya, tinggal + romaji + arti)
4. Isi `conversation` dari 25 会話 (sudah ada, tinggal + romaji + arti)
5. Buang `syllabus.json` + `mondai-chapters.json` setelah migrasi

### Fase 2 — UI
6. Halaman `/kurikulum/:chapter` — tab 文型 / 例文 / 会話 / 📺
7. Video kondisional (tombol tidak muncul kalau `youtubeId` null)

### Fase 3 — Verifikasi
8. Guard: tiap bab punya ≥1 bunpou, ≥1 kotoba, 会話, ≥1 reibun
9. Guard: 0 referensi audio mati
10. 1835 test lama tetap hijau

---

## Catatan penting

**PDF tidak masuk git.** Sudah ditambahkan ke `.gitignore` (`kurikulum mnn/`).
Alasannya: 120MB + hak cipta 3A Corporation. File tetap ada di disk lu untuk
dibaca, tapi tidak akan pernah ter-commit atau ter-deploy.

**Teks buku disimpan di `docs/mnn-*.md`** — itu hasil bacaan, bukan salinan PDF.
Tetap perlu lu review sebelum jadi data app, karena ini materi berhak cipta:
kalau app dipublikasikan, 173 例文 + 25 会話 yang identik dengan buku = masalah.
Lihat catatan hak cipta di `SCOPE-kurikulum.md` §D1.
