# SCOPE — Rombak Kurikulum MNN + Mode Baca/Video per Bab

**Dibuat:** 2026-12-12
**Status:** ✅ **FASE A & B SELESAI** — `curriculum.json` sudah jadi (commit `699315c`).
Fase C (UI) belum. Lihat §9 untuk status terbaru.
**Basis:** audit kode & data `japanese-quiz/` @ `be5969c`
**Menggantikan:** poin 3 di `docs/SCOPE-v3.0.md` ("Mode Baca / Nonton Video per Materi")

---

## 1. Kenapa ini bukan "nambah field video"

Permintaan lu: *"dulu masih random ngambil dari quiz lain, sekarang gw mau lebih terstruktur punya pembelajaran sendiri di kurikulum MNN kayak ngikutin buku, terus ada opsi mode baca/video per babnya."*

Audit menemukan **3 masalah struktural** yang membuat "pembelajaran terstruktur" tidak
mungkin dibangun di atas data sekarang. Kalau langsung nambah halaman baca, hasilnya
akan jadi **bacaan yang isinya salah**.

### Masalah 1 — mapping grammar ke bab tidak cocok dengan judul bab

`syllabus.json` memakai judul bab MNN asli, tapi `grammar_ids`-nya tidak berhubungan
dengan judul itu:

| Bab | Judul (MNN asli) | Seharusnya berisi | Isi `grammar_ids` sekarang |
|---|---|---|---|
| 2 | Kore wa ~ desu | これ/それ/あれ/この/その | **KOSONG** |
| 3 | Koko wa ~ desu | ここ/そこ/あそこ/どこ | **KOSONG** |
| 12 | ~ wa ~ yori ~ desu | より/ほうが/いちばん | より ほうが いちばん どちら ずっと **かった くなかった でした じゃありませんでした** |
| 20 | Futsuu-kei (Plain Form) | bentuk biasa | **KOSONG** |
| 22 | ~ no wa ~ desu | klausa relatif | **KOSONG** |
| 25 | ~ tara, ~ masu | kondisional たら | **何も** (adverb "tidak apa-apa") |

**4 dari 25 bab punya 0 grammar.** Bab 25 judulnya kondisional tapi isinya satu adverb.
Bab 12 judulnya perbandingan tapi 4 dari 9 itemnya bentuk lampau kata sifat.

**Konsekuensi nyata:** pemain buka "Bab 2 — Kore wa ~ desu", lalu tidak dapat materi
これ/それ/あれ sama sekali. Yang dia dapat cuma 55 kartu kosakata tanpa pola kalimat.

### Masalah 2 — 57 dari 110 grammar tidak masuk kurikulum sama sekali

```
VerbForms        13   ← bentuk て/た/ない/たい, inti N5
Adverbs          10   ← いつも/よく/ときどき/あまり/もう/まだ
Conjunctions     10   ← でも/それから/だから/しかし
VerbFormsExt     10
Comparisons       7   ← より/ほうが/いちばん
GivingReceiving   7   ← あげる/もらう/くれる
─────────────────────
Total            57   = 52% materi grammar
```

Jadi separuh materi grammar **tidak pernah muncul** kalau pemain belajar lewat kurikulum.

> **Koreksi penting (sudah gw verifikasi):** 19 dari 57 itu **bukan duplikat** — pola
> sama (`ながら`, `つもり`, `より`, `いちばん`) tapi **soal berbeda**. Contoh:
> `g_nagara` = "おんがくを きき___、べんきょうします", `g_nagara2` =
> "テレビを み___、ごはんを たべます". Jadi 110 item itu sah semua, bukan sampah.
> Tapi **`grammarNotes.json` cuma punya 1 entri per id**, dan `desc`-nya menjelaskan
> pola — bukan membedakan dua soal itu. Artinya untuk pasangan seperti ini, halaman
> baca cukup menampilkan pola **sekali** dengan 2–4 contoh, bukan dua kali.

### Masalah 3 — `/mondai` punya kurikulum kedua yang tidak sinkron

| | `syllabus.json` (Learn/Practice) | `mondai-chapters.json` (`/mondai`) |
|---|---|---|
| Judul bab 1 | Watashi wa ~ desu | Dai 1 Ka — Perkenalan Dasar |
| Judul bab 2 | Kore wa ~ desu | Dai 2 Ka — Aktivitas Sehari-hari |
| Tujuan | — (tidak ada field) | **24 dari 25 bab** objectives-nya template: "Memahami percakapan tentang topik bab N" |
| Soal | 0 | 87 (3–5 per bab) |
| Audio | — | 50 referensi **mati** (`c01-summary.mp3` dll, file tidak ada, kode tidak baca) |

Dua kurikulum, dua judul berbeda, untuk 25 bab yang sama.

### Bonus temuan: bahan mentahnya sudah ada dan bagus

Ini kabar baik — **tidak perlu tulis dari nol**:

| Aset | Isi | Kualitas |
|---|---|---|
| `grammarNotes.json` | 110 item, tiap item punya `desc` Indonesia + `pola` + **2 contoh** (`w`/`k`/`m`) | 110/110 lengkap, 0 kosong |
| `kotoba.json` | 876 kata, semua punya `romaji` + `meaning_id` | 0 tanpa romaji |
| `kotobaKanji.json` | 634 bentuk kanji + bacaan | sudah diperbaiki (poin 4A) |
| `mondai.json` | 87 soal listening, **semua** punya `dialogScript` + `explanation` | 87/87 punya skrip |
| `public/audio/` | 87 mp3 asli MNN | semua file ada |

Artinya: `pola` + `desc` + `ex` dari `grammarNotes` **sudah** bisa jadi 文型 + 例文.
`dialogScript` **sudah** bisa jadi 会話. Yang belum ada cuma **penyusunan per bab**.

---

## 2. 4 keputusan yang harus lu ambil

Scope ini **tidak bisa dieksekusi** sebelum 4 hal ini jelas. Gw tulis rekomendasi gw,
tapi lu yang putuskan.

### D1 — Sumber materi bacaan (paling kritis, soal hak cipta)

MNN hak cipta **3A Corporation**. Pilihannya:

| Opsi | Isi | Risiko hukum | Effort |
|---|---|---|---|
| **A. Tulis sendiri** (rekomendasi) | Kalimat & percakapan original, hanya **urutan grammar** yang ikut buku | Aman | Tinggi |
| B. Adaptasi | Kerangka dari buku, kalimat ditulis ulang | Sedang | Sedang |
| C. Transkripsi buku | Salin 例文/会話 apa adanya | **Tinggi** — jelas melanggar | Rendah |

**Rekomendasi gw: A.** Alasannya bukan cuma hukum — `grammarNotes.json` sudah punya
desc + pola + 2 contoh Indonesia yang ditulis sendiri. Jadi fondasinya sudah orisinal.
Yang perlu ditambah cuma **percakapan per bab** (25 dialog pendek), dan itu bisa ditulis
baru memakai kosakata + grammar yang sudah ada di bab itu.

> ⚠️ Catatan: audio 87 mp3 itu **rekaman asli MNN**. Kalau materinya original tapi
> audionya masih MNN, statusnya tetap abu-abu. Ini perlu keputusan terpisah (lihat §7).

### D2 — Video per bab dari mana

| Opsi | Catatan |
|---|---|
| **A. YouTube publik, embed** (rekomendasi) | Cari video N5 relevan, simpan `videoId` per bab. Risiko: video bisa dihapus/diprivatkan → butuh fallback |
| B. Kosongkan dulu | Struktur siap, isi belakangan. Paling aman, tapi fitur belum kelihatan |
| C. Rekam sendiri | Paling aman & paling cocok materi, tapi butuh produksi 25 video |

**Rekomendasi gw: A**, dengan guard: kalau `videoId` kosong → tombol video tidak muncul
(bukan tombol mati). Dan ada test yang menolak `videoId` format salah.

### D3 — Sedekat apa struktur bab ke buku

| Opsi | Struktur per bab | Effort |
|---|---|---|
| **A. Lengkap** | 文型 → 例文 → 会話 → 練習A/B/C → 問題 | Paling besar |
| **B. Ringkas** (rekomendasi) | 文型 → 例文 → 会話 → 練習 (soal) | Sedang |
| C. Minimal | 文型 → 例文 → soal | Kecil |

**Rekomendasi gw: B.** Alasannya: 練習A/B/C di buku MNN itu drill mekanis (ganti kata
dalam pola). Di app, drill seperti itu **sudah** terjadi lewat kuis kosakata + grammar.
Bikin 3 lapis drill terpisah = duplikasi mekanisme yang sudah ada. Cukup satu blok
練習 yang menggabungkan keduanya.

### D4 — 57 grammar yatim diapakan

| Opsi | Catatan |
|---|---|
| **A. Masukkan ke bab yang sesuai** (rekomendasi) | Kurikulum jadi utuh 110 grammar. Perlu remap manual per item |
| B. Biarkan di luar | Kurikulum tetap bolong 52% |
| C. Jadi "materi tambahan" di akhir bab | Kompromi, tapi pemain tetap tidak dapat urutan belajar yang benar |

**Rekomendasi gw: A.** Tapi ini **kerjaan paling berat** di seluruh scope — 57 item
harus ditempatkan ke bab yang tepat, dan itu butuh pemahaman urutan pedagogis MNN.
Gw tidak mau mengarang mapping tanpa dasar.

**Kabar baiknya:** sebagian besar bisa diturunkan dari isi bukunya sendiri, bukan dikarang:

| Kategori yatim | Bab yang jelas cocok | Dasar |
|---|---|---|
| `Adverbs` (いつも/よく/ときどき/あまり) | **Bab 6** (kegiatan harian) & **Bab 8** | buku MNN ajarkan frekuensi adverb di bab awal |
| `Adverbs` (もう/まだ/ぜんぜん) | **Bab 19** (bentuk た / pengalaman) | もう & まだ butuh bentuk lampau |
| `Comparisons` (より/ほうが/いちばん) | **Bab 12** (sudah ada 3, tinggal gabung) | judul babnya memang perbandingan |
| `GivingReceiving` (あげる/もらう/くれる) | **Bab 7** (sudah ada 3 bentuk lampau) | judul babnya memang memberi-menerima |
| `VerbForms` (ました/ません/ませんでした) | **Bab 6** (bentuk sopan dasar) | bentuk sopan diajarkan bab 6 |
| `VerbForms` (てから/てあります/ておきます/てみます) | **Bab 14–17** (rentang bentuk て) | butuh bentuk て dulu |
| `Conjunctions` (でも/それから/だから/しかし) | **Bab 8–9** | menyambung kalimat butuh 2 klausa |

Jadi bukan 57 keputusan buta — ada ~8 kelompok yang dasar penempatannya jelas.
Sisanya (~10 item) memang perlu lu putuskan.

---

## 3. Bentuk data yang gw usulkan

### 3.1 Satu sumber kebenaran: `curriculum.json` baru

Masalah hari ini: **dua file** (`syllabus.json` + `mondai-chapters.json`) mendeskripsikan
25 bab yang sama dengan judul berbeda. Gw usulkan **satu file** yang menggabungkan keduanya.

```jsonc
{
  "_readme": "Kurikulum MNN. Satu sumber untuk Learn, Practice, dan Mondai. ...",
  "chapters": [
    {
      "chapter": 1,
      "id": "c01",
      "title": "Watashi wa ~ desu",           // judul MNN (urutan saja)
      "title_id": "Perkenalan Diri",
      "goals": [                               // ganti 'objectives' template
        "Bisa memperkenalkan diri dengan わたしは〜です",
        "Bisa menyebut profesi & kewarganegaraan",
        "Mengenal 8 salam dasar"
      ],

      "bunpou": ["g_wa_topic", "g_mo_also", "g_no_possession"],   // 文型
      "kotoba": ["v_watashi", "v_anata", "..."],                  // 単語

      "conversation": {                        // 会話 — D1: ditulis sendiri
        "setting": "Di ruang kelas, dua orang baru bertemu.",
        "lines": [
          { "speaker": "マイク", "text": "はじめまして。マイクです。", "k": "hajimemashite. maiku desu.", "m": "Senang berkenalan. Saya Mike." },
          { "speaker": "田中",   "text": "はじめまして。たなかです。", "k": "...", "m": "..." }
        ],
        "audio": null                          // null = belum ada rekaman sendiri
      },

      "video": { "youtubeId": null, "title": null },   // D2: null = tombol tidak muncul

      "mondaiIds": ["m01", "m02", "m03", "m04"]        // link ke mondai.json (soal listening)
    }
  ]
}
```

**Kenapa satu file:** hari ini judul bab 1 di Learn = "Watashi wa ~ desu", di Mondai =
"Dai 1 Ka — Perkenalan Dasar". Dua sumber → pasti drift. Satu sumber → mustahil drift.

### 3.2 Migrasi, bukan tulis ulang

| Data lama | Jadi apa | Cara |
|---|---|---|
| `syllabus.json` | `curriculum.json` (bunpou, kotoba, goals) | migrasi + perbaiki mapping |
| `mondai-chapters.json` | `curriculum.json` (mondaiIds) + `mondai.json` | buang field audio mati, ganti objectives template |
| `grammarNotes.json` | dipakai apa adanya sebagai 文型 + 例文 | **tidak diubah** |
| `mondai.json` | dipakai apa adanya sebagai 練習 listening | **tidak diubah** |

`grammarNotes` dan `mondai` **tidak disentuh** — keduanya sudah bagus dan sudah dites.
Yang berubah hanya lapisan penyusunnya.

### 3.3 Halaman baca per bab

Rute baru: `/kurikulum/:chapter` — halaman materi (bukan kuis).

```
┌─────────────────────────────────────────┐
│ ← Bab 1 · Watashi wa ~ desu             │
│                                         │
│  [ 文型 Bunpou ]  [ 会話 Kaiwa ]  [ 📺 ] │  ← tab, 📺 hanya kalau ada video
│                                         │
│  は  —  partikel topik                  │
│  pola: topik + は + komentar            │
│  たなかさんは せんせいです。              │
│  → Tanaka adalah guru.                  │
│  ...                                    │
│                                         │
│              [ Mulai Latihan → ]         │
└─────────────────────────────────────────┘
```

Mode **Baca** dan mode **Video** jadi dua tab di halaman yang sama, bukan dua halaman.
Alasannya: pemain biasanya baca dulu, baru nonton (atau sebaliknya) — kalau dua halaman
terpisah, dia harus bolak-balik lewat menu.

---

## 4. Rencana kerja

Urutannya **penting** — kalau dibalik, hasilnya rusak.

### Fase A — Perbaiki fondasi (wajib dulu)

| # | Task | Kenapa harus dulu |
|---|---|---|
| A1 | Audit ulang mapping grammar→bab: 110 item, tentukan bab yang benar untuk masing-masing | Tanpa ini, halaman baca bab 2 akan kosong |
| A2 | Review manual 57 grammar yatim → tempatkan ke bab | Kurikulum harus utuh sebelum di-UI-kan |
| A3 | Tulis 25 percakapan pendek (D1 opsi A) | 会話 belum ada sama sekali |
| A4 | Tulis ulang `goals` 24 bab (sekarang template) | "Memahami percakapan tentang topik bab 2" tidak berguna |

**A1–A4 tidak bisa diotomatiskan.** Ini kerja isi, bukan kerja kode. Gw bisa bantu
draft, tapi lu harus review — terutama A1/A2 karena itu urutan pedagogis.

### Fase B — Data & migrasi

| # | Task | Test |
|---|---|---|
| B1 | Buat `curriculum.json` dari migrasi `syllabus.json` + `mondai-chapters.json` | jumlah bab = 25, tiap bab punya bunpou ≥1, kotoba ≥1 |
| B2 | Hapus 50 referensi audio mati | test: semua field audio menunjuk file yang ada |
| B3 | Sambungkan `mondaiIds` per bab | test: tiap mondai punya bab valid, tiap bab punya ≥1 mondai |
| B4 | Ganti pemakai `syllabus.json` → `curriculum.json` (Learn, Practice) | 1835 test tetap hijau |
| B5 | Hapus `mondai-chapters.json` setelah migrasi | tidak ada import yang tersisa |

### Fase C — UI

| # | Task | Test |
|---|---|---|
| C1 | Halaman `/kurikulum/:chapter` — tab 文型 + 会話 | render test: 25 bab semua bisa dibuka |
| C2 | Tab Video (kondisional, hanya kalau `youtubeId` ada) | test: `youtubeId: null` → tab tidak dirender |
| C3 | Guard `youtubeId` format valid (11 karakter) | test: format salah → gagal |
| C4 | Tombol "Mulai Latihan" → kuis bab itu | test: kuis dapat itemIds sesuai bab |
| C5 | Link dari Learn/Practice/Mondai ke halaman baca | test: tidak ada dead link |

### Fase D — Verifikasi

- 25 bab semua bisa dibuka, tidak ada tab kosong
- Tidak ada bab dengan 0 bunpou
- Total grammar di kurikulum = 110 (semua terpakai)
- 1835 test tetap hijau + test baru
- Lint 0, build sukses
- Cek 390px: halaman baca + tab tidak pecah

---

## 5. ⚠️ Jebakan

1. **Jangan tulis halaman baca sebelum A1–A4 selesai.** Bab 2 & 3 punya 0 grammar —
   halamannya akan kosong dan itu terlihat seperti bug, padahal datanya yang bolong.

2. **`syllabus.json` dipakai 2 tempat** (`Learn.jsx:148,274`, `Practice.jsx:1015`).
   Ganti keduanya sekaligus, jangan separuh — kalau tidak, satu halaman baca
   `curriculum.json` dan satu lagi masih `syllabus.json`, dan hasilnya beda.

3. **`mondai-chapters.json` punya `questions` yang diduplikasi dari `mondai.json`.**
   Saat migrasi, jangan salin `questions` ke `curriculum.json` — simpan **id** saja
   (`mondaiIds`). Kalau disalin, nanti ada dua salinan soal yang bisa beda.

4. **Audio 87 mp3 itu rekaman asli MNN.** Kalau D1 = opsi A (materi original), tapi
   audio masih MNN, ada ketidaksesuaian: percakapan yang ditulis sendiri tidak akan
   cocok dengan audio yang ada. Ini harus diputuskan (lihat §7).

5. **Jangan hapus `mondai-chapters.json` sebelum B5 selesai.** File itu satu-satunya
   sumber `mondaiIds` mapping saat migrasi.

6. **`objectives` 24 bab itu template.** Jangan migrasi apa adanya — harus ditulis
   ulang (A4), kalau tidak, "pembelajaran terstruktur" cuma ganti kulit.

7. **Test 1835 yang ada jangan sampai turun.** Kalau ada test yang mengunci
   `syllabus.json`, ubah test-nya bersama kodenya, bukan menghapus test.

---

## 6. Definition of done

- [ ] Tiap 25 bab punya: judul, goals yang spesifik, ≥1 bunpou, ≥1 kotoba, 会話, ≥1 mondai
- [ ] **0 bab** dengan bunpou kosong
- [ ] **110/110** grammar terpakai di kurikulum (dari 53 sekarang)
- [ ] Halaman `/kurikulum/:chapter` jalan untuk 25 bab, tidak ada tab kosong
- [ ] Mode baca & video jadi tab di halaman yang sama
- [ ] Video hanya muncul kalau ada `youtubeId` valid
- [ ] 0 referensi audio mati
- [ ] Satu sumber kurikulum (tidak ada lagi dua file yang saling bertentangan)
- [ ] 1835 test lama tetap hijau + test baru untuk semua guard di atas
- [ ] Lint 0, build sukses, 390px tidak pecah

---

## 7. Pertanyaan terbuka (di luar 4 keputusan di §2)

1. **Audio MNN vs materi original.** Kalau percakapan ditulis sendiri (D1-A), audio
   87 mp3 MNN tidak lagi cocok. Pilihannya: (a) biarkan audio MNN untuk soal listening
   saja, materi baca tanpa audio; (b) TTS untuk percakapan baru; (c) rekam sendiri.
   **Rekomendasi: (a)** — paling murah, dan listening MNN tetap jadi latihan pendengaran
   yang sah.

2. **`/mondai` dan `/kurikulum/:chapter` jadi dua halaman?** Rekomendasi gw: **satu**
   halaman bab dengan tab 文型 / 会話 / 練習(soal) / 📺. `/mondai` jadi redirect.
   Kalau lu mau tetap dua halaman terpisah, bilang — tapi risikonya pemain bingung
   mana yang harus dibuka dulu.

3. **Nasib `mondai-chapters.json`.** Rekomendasi: hapus setelah B5 (isinya sudah
   pindah ke `curriculum.json` + `mondai.json`).

---

## 8. Estimasi jujur

| Fase | Isi | Effort |
|---|---|---|
| A | Isi materi (audit mapping, 25 dialog, 24 goals) | **paling berat** — ini kerja nulis & review, bukan kode |
| B | Migrasi data + hapus ref mati | Sedang |
| C | UI halaman baca + tab | Sedang |
| D | Verifikasi | Kecil |

**Yang perlu lu tahu:** Fase A **tidak bisa gw selesaikan sendiri dengan benar**. Gw bisa
audit & draft, tapi keputusan "grammar X masuk bab berapa" itu keputusan pedagogis —
kalau gw karang, hasilnya kurikulum yang urutannya ngawur dan lu tidak akan sadar sampai
pemain mengeluh. Jadi Fase A harus iteratif: gw draft → lu review → gw perbaiki.

---

## 9. ✅ STATUS NYATA (2026-12-12)

### Yang sudah selesai

| Fase | Isi | Bukti |
|---|---|---|
| A1–A2 | Mapping 文型 → bab | dibaca dari 目次 buku, 80 文型 |
| A3 | 25 会話 | 234 baris dialog, dari buku |
| A4 | Judul & tujuan bab | 25 judul + 25 `title_id` |
| B1 | `curriculum.json` | commit `699315c` |
| B3 | `mondaiIds` | 87 soal tersambung |

**Data lengkap:** 25 bab · 80 文型 · 173 例文 · **1001 語彙** · 234 baris 会話 · 87 soal.

**Sumber:** dibaca langsung dari dua PDF (keduanya **hasil scan**, tanpa text layer —
dibaca lewat render 130 DPI + vision). Hasil bacaan tersimpan di `docs/mnn-*.md`
supaya bisa diaudit ulang.

### Yang BELUM

| Fase | Isi | Status |
|---|---|---|
| B2 | Hapus 50 referensi audio mati | belum (masih di `mondai-chapters.json`) |
| B4 | Ganti pemakai `syllabus.json` → `curriculum.json` | belum |
| B5 | Hapus `mondai-chapters.json` | belum |
| C1–C5 | Halaman `/kurikulum/:chapter` + tab + video | belum |

### Temuan baru yang harus lu tahu

**1. `grammar.json` sekarang cuma 49 dari 110 yang terpakai.** 61 yatim:

```
Adverbs 11 · Conjunctions 11 · VerbFormsExt 12 · VerbForms 10
GivingReceiving 8 · Comparisons 7 · Particles 2
```

Ini **bukan** karena mapping-nya malas. Buku MNN I memang hanya punya 80 文型,
sementara `grammar.json` punya 110 item. Sisanya (drill tambahan, pola lanjutan)
memang di luar cakupan buku bab 1–25.

**2. Ada 12 文型 buku yang belum punya padanan id di `grammar.json`** — 4 bab:

| Bab | 文型 | Kenapa belum ada |
|---|---|---|
| 3 | ここは〜です / 〜は あそこです | pola ここ/そこ/あそこ belum ada itemnya |
| 20 | 普通形 (4 pola) | bentuk kasual belum ada item |
| 22 | klausa relatif (4 pola) | belum ada item |
| 25 | たら / ても | belum ada item |

**Ini keputusan untuk lu:** apakah 12 文型 ini perlu dibuatkan item `grammar.json`
baru (supaya bisa dites), atau cukup ditampilkan sebagai materi baca saja.
Rekomendasi gw: **tampilkan sebagai baca dulu**, karena keempatnya sudah punya
penjelasan lengkap di `curriculum.json` (`bunpou` + `reibun`).

**3. `syllabus.json` dan `mondai-chapters.json` masih ada dan masih dipakai UI.**
`curriculum.json` sudah siap, tapi belum disambungkan. Sampai B4 selesai, app
masih memakai data lama yang bermasalah (4 bab tanpa grammar).

### Langkah berikutnya (kalau lu mau lanjut)

1. **B4** — ganti `syllabus.json` di `Learn.jsx` + `Practice.jsx` → `curriculum.json`
2. **C1** — halaman `/kurikulum/:chapter` dengan tab 文型 / 例文 / 会話
3. **C2** — tab video (kondisional)
4. **B2/B5** — bersihkan `mondai-chapters.json` setelah migrasi
