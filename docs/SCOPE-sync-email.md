# SCOPE — Perbaikan Sinkronisasi Email

Status: **belum dikerjakan**. Ditulis 2026-12-12, dikerjakan besok.

---

## Kondisi sekarang (hasil audit)

Infrastruktur sync **sudah ada dan cukup lengkap**:

| File | Isi |
|---|---|
| `supabaseClient.js` | 1 instance Supabase, `detectSessionInUrl: true`, `flowType: 'pkce'` |
| `SyncContext.jsx` (479 baris) | anon session, sign in/up, magic link, push/pull, merge |
| `AuthModal.jsx` (302 baris) | tab Masuk / Daftar / Tautkan, email + password, magic link, lupa sandi |
| `SyncSettings.jsx` | UI status sync, tombol aktifkan, tampil email user |
| `syncStore.js`, `merge.js`, `rateLimit.js`, `requestCache.js`, `singleFlight.js` | pendukung |

`.env` lokal sudah terisi `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`.

**Jadi bukan "bangun dari nol" — ini perbaikan.**

---

## Bug yang ditemukan

### BUG 1 — Reset password buntu (paling serius)

Alur sekarang:

```
Klik "Lupa sandi?" → masukkan email → Supabase kirim tautan
→ user klik tautan di email
→ Supabase arahkan balik ke app dengan ?code=... (PKCE)
→ app menukar code jadi sesi  ✅ (detectSessionInUrl: true)
→ ...lalu apa?
```

**Tidak ada apa-apa.** Tidak ada halaman, modal, atau prompt untuk memasukkan
password baru. Bukti:

```
grep "PASSWORD_RECOVERY|updateUser({ password|newPassword"
→ (kosong)
```

`onAuthStateChange` di `SyncContext.jsx:243` hanya menangani `SIGNED_IN` dan
`USER_UPDATED`. Event `PASSWORD_RECOVERY` **tidak ditangani sama sekali**.

Akibatnya: user yang lupa sandi **tidak bisa memulihkan akunnya**. Tautan
terkirim, diklik, user masuk... tapi sandi lama tetap berlaku dan tidak ada
cara menggantinya. Ini jalan buntu yang nyata.

**Perbaikan:**
1. Tangani event `PASSWORD_RECOVERY` di `onAuthStateChange` → set flag
   `recoveryMode`.
2. Kalau flag aktif, tampilkan form "masukkan sandi baru" (modal atau section
   di SyncSettings) — jangan biarkan user masuk ke app seperti biasa.
3. Form itu memanggil `supabase.auth.updateUser({ password })`.
4. Setelah sukses, matikan flag + tampilkan konfirmasi.

### BUG 2 — Magic link tidak punya fallback redirect

`SyncContext.jsx:426` memakai `redirectTo: location.origin`. Kalau app dibuka
dari `http://localhost:5173`, tautan email akan mengarah ke localhost —
**tidak bisa diklik dari HP**. Ini juga bikin bingung saat tes.

Di Supabase, `Site URL` + `Redirect URLs` harus memuat domain produksi
(`https://nihongogakuen.my.id/**` dan `https://japanese-quiz2222.vercel.app/**`).
Itu konfigurasi dashboard, bukan kode — **perlu dicek manual**.

**Perbaikan kode:** pakai origin produksi kalau `import.meta.env.PROD`, dan
tampilkan peringatan kalau origin saat ini localhost (biar tidak bingung
kenapa email mengarah ke localhost).

### BUG 3 — Email rate limit tidak terlihat user

Supabase gratis membatasi ~2–4 email/jam (tanpa SMTP sendiri). Sudah ada
pesan error yang menangani ini (`AuthModal.jsx:56`), tapi user baru tahu
**setelah** gagal.

**Perbaikan:** tampilkan sisa kuota / cooldown sebelum user klik kirim,
bukan sesudah.

### BUG 4 — Tidak ada cara ganti email

`updateUser({ email })` dipakai untuk menautkan email ke akun anonim, tapi
tidak ada UI untuk **mengganti** email akun yang sudah punya email. Kalau user
salah ketik email saat daftar, akunnya terkunci.

**Perbaikan:** tambah opsi "Ganti email" di SyncSettings untuk user yang sudah
login dengan email.

### BUG 5 — Status verifikasi email tidak ditampilkan

Supabase bisa mewajibkan konfirmasi email (`email_confirmed_at`). Kalau belum
dikonfirmasi, user tetap bisa masuk tapi mungkin bingung kenapa fitur tertentu
tidak jalan.

**Perbaikan:** tampilkan badge "email belum diverifikasi" + tombol kirim ulang.

---

## Urutan kerja besok

Prioritas dari yang paling berdampak:

1. **BUG 1 (reset password)** — ini jalan buntu, user tidak bisa pulih.
2. **BUG 2 (redirect URL)** — cek dashboard Supabase + rapikan kode.
3. **BUG 4 (ganti email)** — murah, langsung berguna.
4. **BUG 3 (rate limit UI)** — UX, bukan blocker.
5. **BUG 5 (badge verifikasi)** — nice to have.

---

## Yang perlu dicek di dashboard Supabase (bukan kode)

Buka **Supabase → Authentication → URL Configuration**:

| Setting | Nilai yang benar |
|---|---|
| Site URL | `https://nihongogakuen.my.id` |
| Redirect URLs | `https://nihongogakuen.my.id/**` |
| | `https://japanese-quiz2222.vercel.app/**` |
| | `http://localhost:5173/**` (untuk dev) |

Lalu **Authentication → Providers → Email**:
- "Confirm email" — kalau ON, user harus verifikasi sebelum bisa masuk
- "Secure email change" — kalau ON, ganti email butuh konfirmasi 2 arah

Lalu **Authentication → Rate Limits**:
- lihat batas email/jam (default 2–4 untuk free tier)

Tanpa ini benar, perbaikan kode tidak akan jalan.

---

## Catatan penting

**Jangan pakai custom SMTP dulu.** Supabase free tier tanpa SMTP hanya boleh
kirim ke alamat yang terdaftar sebagai member project. Kalau mau kirim ke email
sembarang, harus pasang SMTP sendiri (Resend/Brevo gratis 100/hari). Ini bisa
jadi langkah terpisah kalau dirasa perlu.

**Test yang harus ada setelah perbaikan:**
- reset password: kirim → klik → masukkan sandi baru → login dengan sandi baru
- magic link: kirim → klik → masuk, progres tidak hilang
- ganti email: ganti → konfirmasi → login dengan email baru
- semua alur di atas dengan sesi anonim yang sudah ada (progres harus selamat)
