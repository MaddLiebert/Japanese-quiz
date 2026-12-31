// ─────────────────────────────────────────────────────────────────────────────
// accountMode.js — bedakan akun TAMU (anonim) vs akun EMAIL.
//
// Aturan main (keputusan pemilik, 2026-12-21):
//   • TAMU  = sesi anonim Supabase → progres terikat ke perangkat ini saja,
//             TIDAK bisa pindah device. Boleh "naik kelas" jadi akun email
//             (progres ikut) lewat updateUser({ email }) — lihat canLinkEmail.
//   • EMAIL = akun permanen → masuk dari perangkat lain, progres ikut.
//   • Menautkan email (updateUser({ email })) HANYA boleh untuk TAMU. Kalau
//     dipanggil saat akun sudah punya email, Supabase mengirim "Confirm your
//     new email address" (GANTI email) — bukan tautan masuk / tautan reset.
//     Itu bug yang bikin user bingung saat klik "Lupa sandi?" / "Kirim tautan".
//
// MURNI: tanpa React / DOM → bisa dites `node --test`.
// ─────────────────────────────────────────────────────────────────────────────

// → 'none' (belum ada sesi) | 'guest' (anonim) | 'email' (akun permanen)
export const accountKind = (user) => {
  if (!user) return 'none';
  const anon = user.is_anonymous === true || (user.is_anonymous == null && !user.email);
  return anon ? 'guest' : 'email';
};

export const isGuest = (user) => accountKind(user) === 'guest';
export const isEmailAccount = (user) => accountKind(user) === 'email';

// Boleh menautkan email ke sesi sekarang? Hanya TAMU.
export const canLinkEmail = (user) => accountKind(user) === 'guest';

// Email akun aktif ('' kalau tamu / belum ada sesi).
export const accountEmail = (user) => (isEmailAccount(user) ? String(user.email || '') : '');

// Email yang sedang MENUNGGU konfirmasi (tamu yang baru mendaftar email).
// Selama ini terisi, akun BELUM jadi akun email: is_anonymous masih true,
// email masih kosong, dan login dengan email itu belum bisa (Invalid login
// credentials). User harus klik tautan di inbox dulu.
export const pendingEmail = (user) => String(user?.new_email || '');

// true = tamu yang sudah minta tautan konfirmasi email, tinggal klik di inbox.
export const hasPendingEmail = (user) => Boolean(pendingEmail(user));

// Dua user = akun berbeda? Dipakai untuk memutuskan: buang progres lokal
// (ganti akun) atau merge (tamu masuk ke akun yang sudah ada).
export const isDifferentAccount = (currentUser, nextUser) => {
  const a = currentUser?.id || '';
  const b = nextUser?.id || '';
  return Boolean(a && b && a !== b);
};

// Label singkat untuk chip akun.
export const accountLabel = (user, language = 'id') => {
  if (isEmailAccount(user)) return accountEmail(user);
  return language === 'id' ? 'Tamu' : 'Guest';
};
