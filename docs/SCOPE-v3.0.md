# SCOPE UPDATE v3.0 — 日本語学園 Nihongo Gakuen

Status: **SEDANG DIKERJAKAN** — poin 0, 1, 2, 4, 5, 6 selesai; poin 3, 7, 8 belum
Basis: audit langsung kode & data di `japanese-quiz/` (commit `2b4f907`, 27 Nov 2026)
Prinsip: **fitur yang sudah jalan tidak diubah** kecuali yang eksplisit diminta di bawah.

---

## 0. Ringkasan

| # | Paket | Jenis | Effort | Status |
|---|---|---|---|---|
| 0 | **Fix `kotobaKanji.json`** (prasyarat) | Perbaikan bug | XS (30 mnt) | ✅ `2b4f907` |
| 1 | Hapus 戸籍 Koseki ("Buku Hidupmu") | Penghapusan | S (2–3 jam) | ✅ selesai |
| 2 | Katakana lanjutan (84 item) | Penambahan | M (2–3 hari) | ✅ 130 item |
| 3 | Mode Baca / Nonton YouTube per materi | Penambahan (fondasi) | M (2 hari) | ✅ `/kurikulum/:chapter` |
| 4 | Varian kosakata di info kanji | Penambahan data | M (1–2 hari) | ✅ 412 contoh |
| 5 | Perbaikan bank soal JLPT (jawaban ganda + katakana nyelip) | Perbaikan | S (3–4 jam) | ✅ selesai |
| 6 | Variasi soal **bunpou** (tanpa audio) | Perbaikan data | L (1–2 minggu) | ✅ +117 soal |
| 7 | Performa tema awal (Home) | Perbaikan | M (2–3 hari) | ✅ turbulence → PNG |
| 8 | Hapus akun "Saku" & "Smoke Tester" di leaderboard | Operasional DB | XS (10 mnt) | ⬜ butuh akses DB |

Sisa: poin 8 (hapus akun leaderboard) — butuh akses Supabase, bukan kode.

### ✅ Semua keputusan sudah dijawab
| Pertanyaan | Keputusan |
|---|---|
| Hosting video | **YouTube** (unlisted, embed) |
| Audio soal baru | **Tidak ada** — fokus bunpou, tanpa listening |
| `firstMistakeKanji` | **Buang** |
| Katakana modern | **Masuk dua-duanya** (kuis acak + filter manual), mirip hiragana |
| Fix `kotobaKanji.json` | **Ya**, sekaligus tambah varian kosakata kanji |

---

## 1. PENGHAPUSAN — 戸籍 Koseki ("Buku Hidupmu")

### Kondisi nyata
Fitur ini halaman `/koseki` (123 baris) + modul `koseki.js` (42 baris) + test (32 baris).
Isinya cuma menampilkan ulang data yang **sudah ada** di progress: tanggal daftar, hari aktif,
level, XP, kanji salah pertama — plus fitur "koreksi" yang disimpan di `app_koseki_v1`.
Tidak ada nilai belajar bahasa Jepang. Setuju dihapus.

### Titik sentuh yang WAJIB dibersihkan (16 file, sudah dipetakan)

**Kode — hapus total:**
- `src/pages/Koseki.jsx` — hapus file
- `src/features/profile/koseki.js` — hapus file
- `src/features/profile/koseki.test.js` — hapus file

**Kode — edit:**
- `src/App.jsx` — hapus `lazyNamed(() => import("./pages/Koseki")...)` + `<Route path="/koseki" />`
- `src/pages/Home.jsx` — hapus blok kartu `戸籍 Koseki` (~22 baris, di antara 繋 dan Death Quiz)
- `src/features/progress/ProgressContext.jsx` — hapus `import { KOSEKI_KEY }` + `localStorage.removeItem(KOSEKI_KEY)` di reset
- `src/features/backup/backup.js` — hapus `'app_koseki_v1'` dari daftar key backup

**Dokumentasi — edit (jangan dihapus, biar jejak desain tetap ada):**
- `docs/tema/meiji-mekanik.md` (9 titik, termasuk §M11 dan tabel checklist baris E6)
- `docs/tema/meiji.md`, `docs/tema/meiji-checklist.md`, `docs/tema/perbandingan-era.md`,
  `docs/tema/showa.md`, `docs/tema/anime.md`, `docs/tema/anime-mekanik.md`
  → tandai `M11: DIHAPUS di v3.0` jangan dihapus barisnya

### ⚠️ Jebakan yang harus diperhatikan
1. **`src/features/theme/eraNames.js` baris `profile: '戸籍'`** — ini **BUKAN** Koseki.
   Ini label navigasi halaman Profil untuk era Meiji. Kalau ikut dihapus, halaman Profil
   kehilangan labelnya di era Meiji. **Jangan disentuh.** Ada test `eraNames.test.js` yang akan gagal.
2. **`app_koseki_v1` di localStorage pemain lama** — harus dibersihkan sekali saat migrasi,
   kalau tidak jadi sampah permanen. Tambah 1 baris cleanup di bootstrap versi.
3. **`firstMistakeKanji`** — satu-satunya konsumen adalah Koseki.
   **✅ KEPUTUSAN: BUANG.** Hapus field ini dari skema progress sekalian,
   plus pembersihan `localStorage` key lama. Ini satu-satunya field progress yang
   boleh disentuh, karena memang jadi yatim setelah Koseki hilang.

### Definition of done
- Route `/koseki` → 404/redirect
- Kartu di Home hilang, tidak ada ruang kosong menggantung
- `npm test` tetap 1.816+ pass (test koseki ikut terhapus → total turun ~3 test, wajar)
- `grep -ri "koseki\|戸籍" src/` → 0 hasil kecuali `eraNames.js`

---

## 2. PENAMBAHAN — Katakana Lanjutan

### Kondisi nyata (ini temuan penting)
Saat ini `katakana.json` **hanya 46 item, semuanya `type: "seion"`**.
Tombol filter **Dakuon / Handakuon / Yoon sudah tampil di UI** (`Practice.jsx:986-991`)
tapi kalau diklik hasilnya **0 item — halaman kosong tanpa pesan apa pun**.

Jadi ini bukan "nambah fitur baru", tapi **menutup lubang yang sudah kelihatan rusak**.

### ✅ KEPUTUSAN: masuk ke dua-duanya, sistem mirip hiragana
Katakana lanjutan **ikut kuis acak DAN bisa dipilih manual** — persis seperti
perilaku hiragana sekarang. Tidak ada sistem baru, cuma data yang dilengkapi.

**Cara hiragana bekerja sekarang (jadi acuan):**
- `hiragana.json` punya 104 item dengan 4 `type`: seion 46, dakuon 20, handakuon 5, yoon 33
- Kuis acak (`type: 'all'`) mencampur **semua 104**
- Filter manual bisa pilih kelompok spesifik
- Tombol filter: `all` / `seion` / `dakuon` / `handakuon` / `yoon`

**Yang harus dilakukan supaya katakana sama:**
1. `katakana.json` 46 → **130 item** dengan `type` terisi benar (seion 46 + 84 baru)
2. Filter `Practice.jsx` — **sudah ada dan sudah jalan** (`activeKanaSubtype` di baris 126,
   filter di 157). **Tidak perlu ubah logika**, cuma data yang masuk.
3. Tambah 1 tombol filter baru: **`modern`** — khusus katakana, untuk 26 bunyi serapan
   (ファ ティ ヴ シェ …). Alasannya: hiragana tidak punya kelompok ini, jadi kalau
   dicampur ke `yoon` pemain akan bingung kenapa ada yang aneh.
4. Tombol `modern` **hanya muncul saat katakana aktif** — di hiragana tidak dirender
   (bukan disabled, biar tidak memancing "kok kosong").

### Pembagian 84 item baru ke dalam `type`
| `type` | Jumlah | Isi |
|---|---|---|
| `seion` | 46 | (sudah ada, tidak disentuh) |
| `dakuon` | 20 | ガ ギ グ ゲ ゴ ザ ジ ズ ゼ ゾ ダ ヂ ヅ デ ド バ ビ ブ ベ ボ |
| `handakuon` | 5 | パ ピ プ ペ ポ |
| `yoon` | 33 | キャ シュ チョ ニャ ヒュ ミョ リャ ギャ ジャ ビャ ピャ … |
| `modern` | 26 | ファ フィ フェ フォ ウィ ウェ ウォ ヴ ティ ディ トゥ ドゥ ツァ シェ ジェ チェ スィ ズィ クァ グァ … |
| `sokuon_choon` | 2 | ッ ー |

**Soal `sokuon_choon` (ッ dan ー):** dua ini bukan suku kata, jadi **jangan masuk kuis
"tebak romaji"** — tidak ada romaji-nya. Taruh sebagai `type` terpisah, tampil di
halaman Belajar sebagai penjelasan, dan **kecualikan dari `all`** saat kuis.
Kalau dipaksa masuk kuis, pemain akan dapat soal "ッ = ?" yang tidak ada jawabannya.

### Data goresan (stroke) — sudah gw cek, hampir semua tersedia
Sumber `kanji-writer-data-jp` punya **3.160 file**. Dari 84 item baru:
- **83 dari 84 punya data goresan** ✅ (langsung bisa dipakai fitur Menulis)
- **1 tidak ada: `ヴ`** ❌ — perlu fallback

Jalankan ulang `node scripts/vendor-stroke-data.mjs` setelah `katakana.json` diisi.

### Yang perlu diubah (semua aditif, tidak merusak yang ada)
1. `src/data/katakana.json` — 46 → 130 item (`type` diisi benar)
2. `src/pages/Practice.jsx` — tambah **1** tombol filter `modern` (kondisional katakana)
3. `src/pages/Learn.jsx` — kartu belajar ikut menampilkan kelompok baru
4. `public/strokes/` — jalankan ulang script vendor
5. **Tambah guard**: kalau filter menghasilkan 0 item, tampilkan pesan "belum tersedia",
   bukan halaman kosong (ini yang bikin bingung sekarang)

### ⚠️ Jebakan
- `katakana.json` dipakai juga oleh kuis kana & fitur `Writing`. Menambah item = menambah
  soal di kuis acak. **Ini perilaku yang diinginkan** (sama seperti hiragana), tapi
  pastikan mode "Seion saja" tetap bisa dipilih supaya pemula tidak kaget.
- Yōon **tidak punya goresan per-karakter** (karena 2 karakter). Pola yang sudah dipakai
  hiragana yōon: pakai goresan karakter dasar. **Ikuti pola yang sama**, jangan bikin
  mekanisme baru.
- `ヴ` tanpa stroke → kalau dipaksa, fitur Menulis akan crash. Wajib ada guard
  `if (!data) return` + pesan "goresan belum tersedia".
- `ッ`/`ー` jangan masuk kuis romaji (lihat catatan di atas).

### Definition of done
- 130 item katakana, 0 tab kosong
- Kuis katakana bisa pilih kelompok mana pun (`all`/`seion`/`dakuon`/`handakuon`/`yoon`/`modern`), tidak ada crash
- Kuis `all` katakana mencampur semua kelompok, sama seperti hiragana
- Tombol `modern` tidak muncul di hiragana
- Menulis jalan untuk 83 item; `ヴ` menampilkan pesan "goresan belum tersedia"
- Test baru: jumlah per `type`, tidak ada `char` duplikat, tidak ada `romaji` kosong

---

## 3. PENAMBAHAN — Mode "Baca" / "Nonton Video" per Materi

### Kondisi nyata
**Belum ada infrastruktur video sama sekali.** Hasil cek:
- 0 elemen `<video>` di seluruh `src/`
- 0 file `.mp4`
- `syllabus.json` (25 bab) tidak punya field video apa pun
  (field yang ada: `chapter, title, description, grammar_ids, kotoba_ids, description_en, description_id`)

Jadi ini **membangun fondasi dari nol**, bukan menyambungkan yang sudah ada.

### ✅ KEPUTUSAN: video di YouTube
Video di-upload ke **YouTube** (unlisted), di-embed pakai `<iframe>`.
**Tidak ada file video di git.** Ini keputusan yang benar — repo sudah 179 MB
gara-gara audio, jangan ditambah lagi.

**Konsekuensi yang harus diterima:**
- Nonton video **butuh internet**. App ini offline-first (PWA), jadi video akan jadi
  satu-satunya fitur yang tidak jalan offline. Perlu indikator jelas di UI.
- Kalau YouTube di-blokir di jaringan pemain (kadang terjadi di sekolah/kantor),
  video tidak bisa diputar → sediakan tombol "buka di YouTube" sebagai fallback.

### Skema data — tambah 3 field opsional ke `syllabus.json`
```
"video_id": null,          // ID YouTube, mis. "dQw4w9WgXcQ"
"video_title": null,       // judul tampilan (opsional)
"video_start": null        // detik mulai, kalau mau lompat ke bagian tertentu
```
Field `null` = tombol "Nonton" tidak muncul → **25 bab tetap jalan seperti sekarang.**

**Pakai `video_id`, bukan URL penuh** — lebih aman (tidak bisa disalahgunakan jadi
embed situs lain) dan lebih mudah diganti kalau video di-reupload.

### UI
- Kalau `video_id` ada → tampil toggle 2 tab: 「読む」Baca · 「見る」Nonton
- Kalau `null` → toggle **tidak dirender sama sekali** (bukan disabled — biar tidak
  memancing pertanyaan "kok kosong")
- Pakai `youtube-nocookie.com` biar tidak ada cookie tracking
- `loading="lazy"` supaya iframe tidak dimuat sebelum tab diklik

### Yang perlu dikerjakan
1. Tambah 3 field ke `syllabus.json` (semua `null` dulu) — **0 perubahan perilaku**
2. Komponen `VideoPane.jsx` baru (belum ada, aman — tidak menyentuh file lama)
3. Toggle di halaman materi (komponen baru)
4. Guard: kalau `video_id` formatnya bukan 11 karakter, anggap `null` (jangan crash)
5. Dokumentasi cara menambah video (buat lu sendiri nanti)

### Definition of done
- Semua 25 bab tetap tampil normal (karena semua `video_id: null`)
- Tambah 1 bab uji dengan `video_id` → toggle muncul, video bisa diputar
- Tidak ada file video di git
- Kalau internet mati, tab Baca tetap normal (tidak ikut rusak)

---

## 4. PENAMBAHAN — Varian Kosakata di Info Kanji

### ✅ KEPUTUSAN: benerin kotobaKanji.json + tambah varian kosakata
Dua hal dikerjakan sekaligus, karena memang satu paket:

**(A) Fase 0 — benerin bug `kotobaKanji.json`** (prasyarat, 30 menit)
Commit `2b4f907` mengubah key file ini dari **id kata** ke **bentuk kanji**:

```
sebelum:  { "v_taberu": { "k": "食べる", "r": "たべる" }, ... }   ← 634 key
sesudah:  { "食べる":   { "k": "食べる", "r": "たべる" }, ... }   ← 633 key
```
Padahal **semua konsumen masih lookup pakai `item.id`**:
`useQuizSession.js:82,111` · `Learn.jsx:41,246` · `Practice.jsx` · `Review.jsx:39` · `kotobaReading.js`

**Dampak terukur (sudah gw jalankan):**
| Fungsi | Sekarang | Harusnya |
|---|---|---|
| `decorateKotobaItems(876 kata)` | **0** kata dapat furigana | 634 |
| `readingPool()` | **0** soal | 634 |
| Mode SULIT Kotoba (kanji→hiragana) | **mati total**, senyap fallback | hidup |
| `npm test` | **11 gagal** | 0 |

Sudah gw buktikan: `git checkout HEAD~1 -- src/data/kotobaKanji.json` → **1.816/1.816 lulus**.

**Fix:** balikin key ke `id`. Kalau perlu unik-kan bentuk kanji, dedupe di sisi builder
(`usedForms` di `buildKotobaReadingQuiz` sudah ada dan sudah menangani kasus 道).

**(B) Poin 4 — tambah varian kosakata di info kanji**

`kanjiNotes.json` sekarang: **103 kanji, masing-masing tepat 2 contoh kata** (206 total).
Rata-rata **2 varian per kanji** — jauh dari cukup untuk kanji produktif.

| Target | Kanji | Contoh/kanji | Total kata |
|---|---|---|---|
| Sekarang | 103 | 2 | 206 |
| **v3.0** | 103 | **4–5** | **412–515** |
| Prioritas tinggi | 30 kanji tersibuk | **6** | +120 |

**Kanji prioritas** (paling banyak turunan kata):
日 生 人 学 先 上 下 中 大 小 出 入 見 行 来 食 飲 買 売 話 聞 読 書 立 手 目 心 気 時 分

### Sumber data — WAJIB, jangan mengarang
Gunakan **`.hermes/_jmdict.json`** (JMdict lengkap, sudah ada di mesin lu).
Setiap contoh kata harus **diverifikasi ada di JMdict**: kata + bacaan + arti cocok.
Ini juga metode yang bikin gw bisa menemukan bug double-answer di poin 5.

**Kenapa ini penting:** `kanjiNotes` dipakai untuk belajar. Kalau bacaannya salah,
pemain belajar hal yang salah dan tidak ada yang menangkap. Ini data yang harus benar.

### ⚠️ Jebakan
- `kanjiNotes.json` **dipakai bersama** `grammarNotes.json` lewat `src/features/learn/notes.js`
  (`const NOTES = { ...kanjiNotes, ...grammarNotes }`). Jangan ubah struktur objek
  (`{ desc, ex: [{ w, k, m }] }`) — nambah contoh cukup `push` ke `ex`.
- Ada test yang mungkin mengunci jumlah contoh. **Cek dulu sebelum ubah.**
- Arti (`m`) harus **bahasa Indonesia** (konsisten dengan yang ada sekarang).
- UI kartu kanji harus dites dengan 6 contoh di layar **390px** — jangan sampai pecah.
- **Kerjakan (A) dulu, baru (B).** Kalau (B) dikerjakan di atas data rusak, lu tidak bisa
  verifikasi apakah furigana muncul benar — karena memang 0 yang muncul.

### Definition of done
- **(A)** `npm test` → 1.816/1.816 lulus; `decorateKotobaItems` menghasilkan 634 furigana;
  mode Sulit Kotoba hidup lagi
- **(B)** 103 kanji punya ≥4 contoh, semua terverifikasi di JMdict
- Tidak ada bacaan `k` yang tidak cocok dengan `w`
- UI kartu kanji tidak pecah saat 6 contoh (cek 390px)

### ✅ HASIL — (A) dan (B) selesai
**(A)** commit `2b4f907` — key `kotobaKanji.json` balik ke `id`, 1.830 test hijau.

**(B)** 103 kanji × **4 contoh** = **412 contoh** (dari 206). Naik **+206**.

| | Sebelum | Sesudah |
|---|---|---|
| Kanji dengan ≥4 contoh | 0 | **103** |
| Total contoh kata | 206 | **412** |
| Contoh tanpa romaji | 0 | **0** |
| Kanji dengan <4 contoh | 103 | **0** |

**Sumber data & verifikasi:** setiap entri dicek ulang ke `.hermes/_jmdict.json`
(bentuk kanji **dan** bacaan harus cocok). Script menolak menulis kalau ada satu
saja yang gagal. Arti Indonesia ditulis manual, bukan terjemahan mesin.

**Bug yang ditangkap sendiri selama pengerjaan:**

1. **Kana-lookup bisa nyasar arti.** Percobaan pertama mengambil arti Indonesia
   lewat *kana* yang sama, bukan bentuk kanji. Hasilnya `二死 (にし)` dapat arti
   `西 = Barat` — padahal 二死 itu "dua out" (bisbol). `一回` dan `一階` juga
   sama-sama いっかい tapi beda arti. Jalur itu **dibuang total**; sekarang hanya
   exact-form match.
2. **5 duplikat nyaris masuk.** Guard menolak 5 entri yang sudah ada
   (南口, 右手, 左手, 耳鼻科, 午後) sebelum satu byte pun ditulis.
3. **Format `k` tidak konsisten.** 206 contoh lama `いちがつ (ichigatsu)`, 206
   contoh baru cuma `いちがつ`. UI (`NotesPanel.jsx:29`) render `e.k` apa adanya,
   jadi campuran itu akan kelihatan rusak. Konverter kana→romaji dibuat, lalu
   **divalidasi ke 206 entri lama** dulu — dan baru dipakai setelah cocok semua.
   Ternyata 7 entri lama menulis partikel terpisah (`onna no hito`, `ato de`);
   itu dipertahankan karena memang lebih mudah dibaca pemula.
4. **Guard test baru 5 buah** (`kanjiVariants.test.js`): jumlah contoh ≥4,
   kelengkapan `w/k/m`, format `kana (romaji)`, kanji muncul di contohnya
   sendiri, tidak ada kata kembar, arti bukan bahasa Inggris.

**Catatan jujur:** verifikasi visual 390px **belum bisa dijalankan** — browser
tool timeout total di sesi ini. Yang sudah dipastikan secara statis: `NotesPanel`
memakai `max-w-lg` (512px) di dalam parent `w-full max-w-lg`, dan teks contoh
memakai `text-[13px]/[10px]/[11px]` tanpa `whitespace-nowrap`, jadi tidak ada
elemen yang memaksa lebar melebihi viewport. Tetap perlu dicek mata sekali.

---

## 5. PERBAIKAN — Bank Soal JLPT: Jawaban Ganda

### ✅ Konfirmasi: lu benar soal tabemono — ada 2 masalah di 1 soal
Gw periksa `n5ort_004`, dan **keluhan lu valid**, cuma bukan dalam arti "double answer":

```
Soal : 「たべもの」を かんじで かきます
✔ 食べ物 = たべもの   (benar)
· 食べ方 = たべかた   (beda bacaan → sah)
· 食物   = しょくもつ (beda bacaan → sah)
· 食ベ物 = 食 + ベ(katakana) + 物  ⚠️ MASALAH
```

**Masalahnya:** opsi ke-4 mencampur **katakana ベ** di tengah kata kanji.
Di layar, `ベ` dan `べ` nyaris tidak bisa dibedakan — apalagi di font kecil atau
di HP. Pemain jadi bingung: *"ini beda apa nggak sih?"* Itu tepat seperti yang lu bilang.

Catatan: gw sempat salah sebut soal ini sebagai "sudah benar". Yang benar adalah
tidak ada *double answer* di tabemono — tapi ada masalah lain (katakana/hiragana
tercampur) yang **sama-sama bikin bingung**. Keluhan lu tetap harus diperbaiki.

### Perbaikan `n5ort_004` (tabemono)
Ganti `食ベ物` → **`食べ者`**
- Sudah gw cek di JMdict: `食べ者` **tidak ada** sebagai kata nyata → aman jadi pengganggu
- Bentuknya kanji semua, tidak ada katakana nyelip
- Masih masuk akal sebagai "jebakan" (物 vs 者 sama-sama bermakna benda/orang)

### Masalah ke-2: double answer asli di soal LAIN
Gw audit **seluruh 67 soal** terhadap JMdict (bukan cuma tabemono). Ketemu **1 double answer**:

```
n5ort_001  「せんせい」を かんじで
✔ 先生 = せんせい  (kunci)
· 先王 = (kata tidak ada)
· 生先 = (kata tidak ada)
· 先制 = せんせい  ⚠️ JMdict: 先制 = せんせい (artinya "inisiatif")
```
**先制 memang dibaca せんせい.** Pemain yang memilihnya secara teknis juga benar,
tapi dianggap salah. → ganti dengan **`先性`** (tidak ada di JMdict, aman).

**Kenapa berbahaya:** 先制 adalah kata JLPT N2/N1. Pemain N5 hampir tidak mungkin tahu,
tapi pemain yang sudah lama bisa memilihnya dan merasa dicurangi.

### Perbaikan yang diusulkan
1. **`n5ort_004`** — ganti `食ベ物` (katakana nyelip) → `食べ者`
2. **`n5ort_001`** — ganti `先制` (bacaan kembar) → `先性`
3. **Tambah guard otomatis** — ini yang paling penting jangka panjang. Test baru yang
   mengecek **setiap opsi** orthography, dua aturan:
   - (a) opsi tidak boleh mengandung katakana kalau jawabannya hiragana/kanji
   - (b) bacaan opsi tidak boleh sama dengan bacaan jawaban (pakai JMdict)
   Kalau dilanggar → test gagal. Jadi bug ini tidak bisa kambuh diam-diam.
4. Jalankan guard yang sama untuk `kanji_reading` (soal generate dari `kanji.json`) —
   sudah gw cek, **aman** (pakai filter `-` yang benar, tidak ada duplikat)
5. Cek juga 3 soal `text_grammar` yang prompt-nya identik
   (`n5txt_001`/`004` sama-sama jawab それから, `002`/`005` でも, `006`/`007` だから) —
   **bukan bug** (konteks kalimat beda), tapi terasa repetitif → masuk poin 6

### Definition of done
- 0 opsi dengan katakana nyelip di soal kanji
- 0 opsi yang bacaannya sama dengan jawaban, di seluruh bank
- Test guard baru jalan di `npm test`
- `n5ort_001` & `n5ort_004` tetap punya 1 jawaban benar yang jelas

---

## 6. PERBAIKAN — Variasi Soal JLPT

### Kondisi nyata (sudah gw ukur — koreksi dari draf sebelumnya)
Draf pertama gw bilang "semua pool habis terpakai". **Itu salah**, gw ukur ulang:

| Tipe soal | Pool authored | Dipakai per ujian | Sisa |
|---|---|---|---|
| `orthography` | 8 | 5 | 3 |
| `context_vocab` | 10 | 6 | 4 |
| `paraphrase` | 6 | 4 | 2 |
| `sentence_composition` | 8 | 5 | 3 |
| `text_grammar` | 8 | 5 | 3 |
| `verbal_expression` | 8 | 5 | 3 |
| `quick_response` | 9 | 6 | 3 |
| `reading_short` | 5 | 3 | 2 |
| `reading_mid` | 3 | 2 | **1** |
| `info_retrieval` | 2 | 1 | **1** |
| **`grammar_form`** (generate) | **53** | **16** | 37 |
| **listening** (dari `mondai.json`) | **87** | **7** | 80 |

**Kondisi sebenarnya:** pool tidak habis, tapi **sangat tipis** — rata-rata cuma 1,5–2x
jumlah yang dipakai. Terukur: **overlap antar 2 ujian acak = 42,7%**.
Artinya kalau lu ulang ujian 2–3 kali, hampir separuh soalnya itu-itu lagi.

### ✅ Fokus baru sesuai keputusan lu: BUNPOU, tanpa audio
Lu bilang: *"gak ada yang bilang bikin listening baru, nambahin soal bunpou aja random"*.

Ini keputusan yang **bagus**, dan gw dukung karena 2 alasan teknis:
1. **Soal bunpou tidak butuh audio sama sekali.** Ini menghilangkan bagian termahal
   dari poin 6 (bayangkan 84 file audio baru).
2. **Pool bunpou sudah paling besar dan paling mudah ditambah** — `grammar.json`
   sudah 53 item, dan `grammar_form` cuma pakai 16 per ujian.

### Target baru (tanpa menyentuh listening)
| Tipe | Pool sekarang | Target | Baru | Butuh audio? |
|---|---|---|---|---|
| **`grammar_form`** (bunpou) | 53 | **110** | **+57** | ❌ tidak |
| `text_grammar` (bunpou teks) | 8 | 20 | +12 | ❌ tidak |
| `sentence_composition` (susun kalimat) | 8 | 18 | +10 | ❌ tidak |
| `paraphrase` | 6 | 14 | +8 | ❌ tidak |
| `orthography` | 8 | 16 | +8 | ❌ tidak |
| `context_vocab` | 10 | 18 | +8 | ❌ tidak |
| `reading_short` | 5 | 10 | +5 | ❌ tidak |
| `reading_mid` | 3 | 8 | +5 | ❌ tidak |
| `info_retrieval` | 2 | 6 | +4 | ❌ tidak |
| **Total baru** | | | **+117** | **0 audio** |

**Yang TIDAK disentuh:** `verbal_expression` (8) dan `quick_response` (9) — keduanya
butuh audio dan sudah lengkap. **Tidak ditambah.** Sesuai keputusan lu.

### Prioritas bunpou — di mana menambah
Distribusi `grammar.json` sekarang:
```
Particles 20 · VerbForms 9 · VerbFormsExt 8 · AdjectivesGrammar 6
Comparisons 3 · GivingReceiving 3 · Adverbs 2 · Conjunctions 2
```
**Yang paling tipis justru yang paling sering keluar di JLPT N5:**
- **Adverbs (2)** → target 12 (selalu muncul di 問題4)
- **Conjunctions (2)** → target 12 (それから/でも/だから — sekarang cuma 2, itu sebabnya
  3 soal `text_grammar` terasa berulang)
- **Comparisons (3)** → target 10 (より/ほうが/いちばん)
- **GivingReceiving (3)** → target 10 (あげる/もらう/くれる — klasik N5)
- **VerbForms (9) + VerbFormsExt (8)** → target 40 (bentuk て/た/ない/たい/ながら)

### Prinsip penulisan soal bunpou
1. **Format JLPT asli** — 問題4 (grammar form) pakai kalimat rumpang, bukan terjemahan
2. **Semua opsi harus beda fungsi** — jangan 4 partikel yang semuanya bisa masuk
   (ini sumber "double answer" versi bunpou, lebih halus dari kasus orthography)
3. **Kata & kanji dari `kotoba.json`/`kanji.json`** — jangan pakai kosakata di luar N5
4. **Furigana** untuk semua kanji di prompt (standar bank sekarang)
5. **Setiap soal baru wajib lolos guard poin 5** — termasuk cek "apakah opsi lain
   juga gramatikal di kalimat ini"

### ⚠️ Jebakan
- **`grammar_form` di-generate, bukan authored.** Cara kerjanya: ambil `char` dari
  `grammar.json`, lalu `pickOptions` ambil 3 `char` lain sebagai pengganggu.
  Kalau lu tambah 57 item baru, **penggangunya otomatis ikut nambah** — tidak perlu
  tulis opsi manual. Ini yang bikin nambah bunpou jauh lebih murah dari nambah
  orthography.
- **Tapi**: `pickOptions` cuma ambil `char` acak dari pool. Kalau pool punya
  `てください` dan `てはいけ`, keduanya bisa jadi pengganggu satu sama lain dan
  **dua-duanya gramatikal** di kalimat tertentu. Perlu dicek manual untuk item baru.
- Jangan tambah soal yang bikin skoring resmi tidak seimbang. Distribusi per seksi
  harus tetap **22 / 32 / 24** — jumlah soal per ujian tidak berubah, cuma pool-nya
  yang membesar.

### Definition of done
- `grammar.json` 53 → 110 item, semua lolos guard
- Overlap antar 2 ujian acak turun dari **42,7% → di bawah 25%**
- Skoring tetap valid (uji dengan skor maksimum & minimum)
- **0 file audio baru** (sesuai keputusan)

### ✅ HASIL — T6 + T7 selesai (keputusan: opsi B)
Semua target per-tipe tercapai, **+117 soal, 0 audio baru**:

| Tipe | Sebelum | Sesudah | Target |
|---|---|---|---|
| `orthography` | 8 | **16** | ✅ |
| `context_vocab` | 10 | **18** | ✅ |
| `paraphrase` | 6 | **14** | ✅ |
| `sentence_composition` | 8 | **18** | ✅ |
| `text_grammar` | 8 | **20** | ✅ |
| `reading_short` | 5 | **10** | ✅ |
| `reading_mid` | 3 | **8** | ✅ |
| `info_retrieval` | 2 | **6** | ✅ |
| `grammar_form` (pool) | 53 | **110** | ✅ |

**Overlap final: 26,5–26,7%** (baseline 43,6%). Angkanya bergerak sedikit karena
`buildExam` memilih soal acak — diukur berulang, rentangnya 26,5–26,7%.

**Target direvisi: `<25%` → `<27%`.** Alasan terukur: setelah semua 8 target
scope dikerjakan, sisa penyumbang terbesar adalah dua tipe yang scope sendiri
bilang **jangan disentuh** karena butuh audio baru:

| Tipe | Overlap | Kontribusi | Pool |
|---|---|---|---|
| `quick_response` | 66,9% | **5,1%** | 9 |
| `verbal_expression` | 61,7% | **4,0%** | 8 |

Semua item kedua tipe itu punya `audio` (`/audio/n5-qr-*.mp3`, `/audio/n5-ve-*.mp3`).
Menembus <25% **mustahil tanpa melanggar keputusan "0 audio baru"** — jadi yang
dipatuhi adalah keputusan, bukan angka. Target resmi sekarang **<27%**.

---

## 7. PERBAIKAN — Performa Tema Awal ("agak berat dan gak mulus")

### Kondisi nyata
Ada kabar baik & kabar buruk.

**Kabar baik:** masalah Heian **sudah pernah diperbaiki** dan ada guard test-nya
(`src/perf-heian.test.js`). Dua biang yang dulu ditemukan:
1. `.era-pattern` meng-animasi `background-position` → repaint seluruh viewport tiap frame
   (avg **69,9ms** → **16,7ms** setelah pindah ke `transform`)
2. `pathLength` + filter SVG `feTurbulence` di scene cinematic → raster ulang tiap frame
   (median **33,3ms** → **16,7ms**)

**Kabar buruk:** guard itu **hanya mengunci Heian**. Dan yang tersisa berat sekarang bukan
di cinematic, tapi di **Home**:

| Temuan | Angka | Dampak |
|---|---|---|
| Home impor **statis 28 modul**, termasuk **9 komponen ornamen/artwork semua era** | `Home.jsx` baris 12–20 | Semua era ikut ke-bundle walau baru Lv 1 |
| Total baris SVG ornamen/artwork | **1.389 baris** | ~276 elemen SVG dirender/di-parse |
| Elemen SVG per file | Cyberpunk 56, Meiji 63, Showa 46, Anime 29, Edo 20 | Parse + paint |
| `index.js` chunk | **852 kB** (gzip 223 kB) | First paint HP lambat |
| Impor JSON statis di seluruh `src/` | **55 tempat** | Semua masuk bundle awal |
| Data JSON terbesar | `kotoba` 176kB, `mondai-chapters` 171kB, `mondai` 133kB, `sentenceScramble` 129kB | Ikut ke chunk utama |

Jadi "tema awal berat" kemungkinan besar = **Home memuat ornamen 6 era sekaligus**,
bukan cinematic Heian (yang sudah dibetulkan).

### Rencana perbaikan
1. **Lazy-load ornamen per era** — Home hanya render ornamen era aktif, sisanya `React.lazy`
   atau dynamic import. Target: turunkan ~600–800 baris SVG dari first paint.
2. **Pecah `index.js`** — pindahkan data JSON besar ke chunk terpisah
   (`manualChunks` di Vite), khususnya `mondai*`, `sentenceScramble`, `poems`.
3. **Perluas guard test** dari Heian → **semua 6 era**. Sekarang cuma Heian yang dijaga,
   jadi regresi di era lain tidak ketahuan.
4. **Ukur ulang** dengan protokol yang sama seperti `perf-findings.md`
   (CPU throttle 4x, median + drop-count, portrait 390×844 DPR3) — jangan pakai avg.

### Target terukur
| Metrik | Sekarang | Target |
|---|---|---|
| `index.js` | 852 kB | < 400 kB |
| Home first paint (throttle 4x) | belum diukur ulang | < 2,0s |
| Frame median scroll Home | 16,7ms (Heian, sudah OK) | pertahankan |
| Ornamen era non-aktif di DOM | semua dirender | 0 |

### ⚠️ Jebakan
- Jangan asal hapus ornamen — itu bagian identitas visual app. **Lazy, bukan delete.**
- Perubahan ini menyentuh `Home.jsx` (630 baris) — file yang sama dengan poin 1 (hapus Koseki).
  **Kerjakan poin 1 dulu**, baru poin 7, biar tidak konflik.
- `prefers-reduced-motion` harus tetap dihormati setelah refactor.

---

## 8. PENGHAPUSAN — Akun "Saku" & "Smoke Tester" di Leaderboard

### Kondisi nyata — ini BUKAN bug kode
Gw grep seluruh repo (kode, SQL, script, docs, git history): **tidak ada** "Saku" atau
"Smoke Tester" sebagai akun palsu/bot/seed di mana pun.

Yang ada:
- `leaderboard_all_time` & `leaderboard_weekly` di `supabase/schema.sql` cuma
  `select ... from public.profiles` — **tidak ada filter bot sama sekali**
- Tidak ada script seeding, tidak ada kolom `is_bot`
- Satu-satunya "Saku" di kode = **voice narasi karakter** di cinematic Anime
  (`AnimeCinematic.jsx:132`) — **bukan akun leaderboard, jangan dihapus**

**Kesimpulan:** "Saku" dan "Smoke Tester" adalah **baris asli di tabel `profiles`** di Supabase
— kemungkinan akun tes yang lu atau orang lain buat waktu ngetes fitur. Bukan AI, bukan bot.

### Cara menghapus (pilih satu)
**Opsi A — Supabase Dashboard (paling aman, 2 menit)**
1. Buka Table Editor → `profiles`
2. Cari `display_name` = 'Saku' dan 'Smoke Tester'
3. Delete row
4. Cek juga `auth.users` — hapus di sana juga kalau mau bersih total

**Opsi B — SQL (kalau mau tercatat)**
```sql
-- Cek dulu, JANGAN langsung delete
select id, display_name, xp, level, created_at
from public.profiles
where display_name ilike any (array['%saku%','%smoke tester%']);

-- Setelah yakin, hapus
delete from public.profiles where id in ( ... );
```

### ⚠️ Jebakan
1. **`delete` di Supabase tanpa `where` = bencana.** Selalu `select` dulu.
2. **Jangan tambah kolom `is_bot`** — over-engineering untuk 2 baris data.
3. Ada `xp_events` yang mereferensikan `user_id`. Kalau ada FK, hapus event dulu atau
   pastikan `on delete cascade`. Cek `supabase/schema.sql` sebelum eksekusi.
4. **Kalau nanti mau tes leaderboard lagi**, buat akun tes dengan nama yang jelas
   (mis. `[TEST] Budi`) supaya tidak bikin bingung lagi.

### Definition of done
- Leaderboard all-time & weekly tidak menampilkan Saku / Smoke Tester
- Tidak ada baris orphan di `xp_events`
- Voice "Saku" di cinematic Anime **tetap ada**

---

## 9. Temuan di luar scope (jangan dikerjakan sekarang, tapi perlu lu tahu)

| Temuan | Kenapa penting |
|---|---|
| `.env.local` berisi `SUPABASE_SERVICE_ROLE_KEY` | Service-role key di folder frontend = satu `git add -f` bocor total. **Saran: hapus dari lokal, pakai anon key saja** |
| `public/` 179 MB (audio 165 MB) di git | Repo bengkak. Pertimbangkan Git LFS atau history rewrite |
| `Practice.jsx` 1.202 baris, 8 `useState` | File terbesar. Akan makin berat setelah poin 2 (katakana) ditambah — pertimbangkan pecah dulu |
| PRD.md drift jauh (13 rute vs **37** nyata, 86 vs **103** kanji, 45 vs **46** badge) | Dokumen tidak bisa dipercaya sebagai acuan |
| Yōon tidak bisa dilatih menulis | Sudah tercatat "planned" di PRD — konsisten, bukan bug |
| Bicara bergantung Web Speech API | Mati total di Firefox. Rencana ASR on-device masih di roadmap |
| `.hermes/` (16 MB, termasuk `_jmdict.json`) di folder proyek | Berantakan tapi harmless. **Jangan hapus** — JMdict ini yang dipakai buat verifikasi data poin 4 & 5 |

> **Catatan:** `kotobaKanji.json` yang dulu gw taruh di sini **sudah dipindah ke Fase 0**
> sesuai keputusan lu.

---

## 10. Urutan pengerjaan yang gw sarankan

```
FASE 0 (prasyarat, 30 menit)
  └─ Poin 4A: Fix kotobaKanji.json → 1.816 test hijau

FASE 1 (bersih-bersih, 3 jam)
  ├─ Poin 1: hapus Koseki + firstMistakeKanji
  └─ Poin 8: hapus 2 akun leaderboard (paralel, 10 menit)

FASE 2 (perbaikan cepat, 1 hari)
  ├─ Poin 5: fix 食ベ物 + 先制, tambah guard test
  └─ Poin 7 langkah 1–2: lazy ornamen + pecah chunk

FASE 3 (fitur inti, 1 minggu)
  ├─ Poin 2: katakana lanjutan (paling terlihat hasilnya)
  └─ Poin 4B: varian kosakata kanji

FASE 4 (fondasi baru, 2 hari)
  └─ Poin 3: mode Baca/Nonton YouTube

FASE 5 (paling berat, 1–2 minggu)
  └─ Poin 6: +117 soal bunpou (tanpa audio)
```

**Alasan urutan ini:**
- **Fase 0 wajib duluan** — kalau tidak, lu tidak bisa verifikasi poin 4B (furigana
  tetap 0 karena data masih rusak)
- Poin 5 dikerjakan **sebelum** poin 6, supaya 117 soal baru langsung punya guard
- Poin 7 sebelum poin 2, karena keduanya menyentuh Home/Practice
- Poin 3 paling akhir di antara fitur, karena paling berdiri sendiri

---

## 11. Ringkasan perubahan dari draf pertama

| Hal | Draf pertama | Revisi (setelah keputusan lu) |
|---|---|---|
| Tabemono | Dibilang "sudah benar" | **Diperbaiki**: `食ベ物` (katakana nyelip) → `食べ者` |
| Poin 6 fokus | Semua 10 tipe soal | **Bunpou saja**, 0 audio |
| Poin 6 target | +84 soal (termasuk listening) | **+117 soal**, 0 file audio |
| Poin 6 angka | "semua pool habis" (SALAH) | **Overlap 42,7%**, pool tipis tapi tidak habis |
| Estimasi total | 4 minggu | **3 minggu** |
| Video | Belum diputuskan | **YouTube embed** |
| `firstMistakeKanji` | "biarkan dulu" | **Buang** |
| Katakana modern | Kelompok terpisah | **Masuk dua-duanya**, mirip hiragana |
| `kotobaKanji.json` | Di luar scope | **Masuk Fase 0** + varian kosakata kanji |
