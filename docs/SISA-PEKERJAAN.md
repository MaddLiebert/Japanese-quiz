# Sisa pekerjaan — untuk lanjut besok

Status per akhir sesi ini: **1917 test lulus, build sukses, lint bersih.**

---

## 1. Hapus akun "Saku" & "Smoke Tester" di leaderboard

**Butuh:** akses DB Supabase (bukan kode).

Ini operasional data, bukan perubahan kode. Cara kerjanya:

- Kalau ada `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` di `.env`,
  penghapusan lewat dashboard Supabase → tabel profil/leaderboard → hapus baris.
- Anon key TIDAK bisa menghapus user (butuh service role). Jadi paling aman
  lewat dashboard, atau SQL editor:
  ```sql
  -- cek dulu siapa yang akan kena
  select id, username, xp from profiles where username in ('Saku', 'Smoke Tester');
  -- baru hapus setelah yakin
  delete from profiles where username in ('Saku', 'Smoke Tester');
  ```
- Catatan: kalau ada foreign key (riwayat kuis, achievement), hapus anak dulu
  atau pakai `on delete cascade` kalau skemanya sudah begitu.

**Yang gw butuh dari lu:** konfirmasi mau lewat dashboard sendiri, atau kasih
akses supaya gw yang jalankan.

---

## 2. Video per bab (25 bab)

**Butuh:** daftar URL YouTube dari lu.

Sekarang semua bab punya `video.youtubeId = null`, jadi tab Video otomatis
tidak muncul (sengaja — tombol mati lebih buruk daripada tidak ada tombol).

Kalau URL sudah ada, isinya tinggal dimasukkan ke
`scripts/build-curriculum.mjs` → objek `VIDEO` per bab, lalu jalankan
`node scripts/build-curriculum.mjs`. Tab Video langsung muncul untuk bab
yang punya `youtubeId`.

Format yang gw butuh: cukup ID video atau URL lengkap, per nomor bab.
Contoh:
```
1: https://www.youtube.com/watch?v=xxxxxxxxxxx
2: https://www.youtube.com/watch?v=yyyyyyyyyyy
```

---

## 3. 12 文型 tanpa item `grammar.json` (opsional)

**Keputusan lama:** tampil sebagai baca saja. Sudah jalan.

Bab yang terdampak: **3, 20, 22, 25**
- bab 3: ここは〜です / 〜は あそこです
- bab 20: 普通形 (4 pola)
- bab 25: たら / ても
- bab 22: klausa relatif (4 pola)

Keempatnya **sudah punya penjelasan lengkap ID + EN** di `bunpouExtra.json`,
jadi bisa dibaca di halaman `/kurikulum/:chapter`. Yang belum: soal latihan
untuk pola-pola itu.

Kalau mau dibuatkan soal, itu pekerjaan baru: tambah item ke `grammar.json`
(format sama seperti 110 item yang ada) lalu petakan di `BUNPOU_NOTE_MAP`.

---

## Perubahan yang belum di-commit (BUKAN dari sesi ini)

Ada beberapa file berubah yang **bukan** hasil kerja sesi kurikulum/tema/nav.
Sudah ada sejak sesi sebelumnya dan sengaja tidak gw sentuh:

```
M src/features/backup/backup.js
M src/features/deathquiz/deathQuiz.test.js
M src/features/n5exam/n5exam.js
M src/features/progress/ProgressContext.jsx
M src/features/writing/writing.js
M src/features/writing/writing.test.js
?? src/features/n5exam/bunpouGuard.test.js
?? src/features/n5exam/orthographyGuard.test.js
?? src/features/quiz/katakanaData.test.js
?? src/data/katakanaSpecial.json
?? public/strokes/*.json   (30 file)
```

Semua test tetap lulus dengan file-file ini ada. Sebelum commit, cek dulu
apakah perubahannya disengaja.

---

## Cara cepat verifikasi besok

```bash
cd ~/Documents/japanese-quiz
npm test          # harus 1917 lulus
npm run build     # harus sukses
npm run dev       # cek /kurikulum/1, /learn, /mondai
```

Script bantu yang sudah ada:

| Script | Kegunaan |
|---|---|
| `node scripts/preview-kotoba.mjs 1` | cek furigana + arti 語彙 per bab |
| `node scripts/preview-bunpou.mjs 14` | cek penjelasan pola ID/EN |
| `node scripts/preview-render.mjs` | cek garis bawah partikel |
| `node scripts/check-back-loops.mjs` | cari tombol kembali yang masih push |
| `node scripts/profile-themes.mjs` | skor beban per tema |
