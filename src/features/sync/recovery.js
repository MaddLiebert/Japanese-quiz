// ─────────────────────────────────────────────────────────────────────────────
// recovery.js — penanda & validasi alur "lupa sandi" (PASSWORD_RECOVERY).
//
// Kenapa ada file ini: tautan reset dari Supabase membawa sesi yang SAH. Tanpa
// penanda, user yang klik tautan langsung masuk app seperti biasa — sandi lama
// tetap berlaku dan tidak ada cara menggantinya (jalan buntu). Penanda di sini
// membuat app tahu "sesi ini hasil klik tautan reset", sehingga wajib lewat
// form sandi baru sebelum boleh dipakai normal.
//
// Disimpan di localStorage supaya tidak hilang kalau halaman ter-reload di
// tengah alur (mis. pull/merge memicu reload). Diberi TTL + diikat ke user id
// supaya tidak mengunci user selamanya kalau alurnya batal di tengah jalan.
//
// MURNI: `storage` dan waktu disuntik → bisa dites `node --test` tanpa browser.
// ─────────────────────────────────────────────────────────────────────────────

export const RECOVERY_KEY = 'sync_password_recovery_v1';
export const RECOVERY_TTL_MS = 60 * 60 * 1000; // 1 jam
export const MIN_PASSWORD = 6;

// Validasi sandi baru. `confirm` opsional (form memakai dua kolom).
export const validateNewPassword = (password, confirm) => {
  const pw = String(password ?? '');
  if (!pw) return { ok: false, code: 'empty' };
  if (pw.length < MIN_PASSWORD) return { ok: false, code: 'short' };
  if (confirm != null && pw !== String(confirm)) return { ok: false, code: 'mismatch' };
  return { ok: true };
};

const readRaw = (storage) => {
  try { return JSON.parse(storage?.getItem(RECOVERY_KEY) || 'null'); } catch { return null; }
};

// Tandai bahwa sesi saat ini berasal dari tautan reset sandi.
export const markRecovery = (storage, userId, now = Date.now()) => {
  if (!storage) return;
  try {
    storage.setItem(RECOVERY_KEY, JSON.stringify({
      uid: userId ? String(userId) : null,
      at: Number(now) || Date.now(),
    }));
  } catch { /* storage penuh/diblokir → alur tetap jalan, hanya tak tahan reload */ }
};

export const clearRecovery = (storage) => {
  try { storage?.removeItem(RECOVERY_KEY); } catch { /* noop */ }
};

// true = user sedang dalam alur reset dan WAJIB mengganti sandi dulu.
export const isRecoveryPending = (
  storage, userId, now = Date.now(), ttl = RECOVERY_TTL_MS,
) => {
  const raw = readRaw(storage);
  if (!raw || typeof raw !== 'object') return false;
  const at = Number(raw.at) || 0;
  // Tanpa waktu = penanda rusak; kadaluarsa = jangan kunci user selamanya.
  if (!at || now - at > ttl) return false;
  if (!userId) return true; // sesi belum terbaca → anggap masih dalam alur
  return !raw.uid || raw.uid === String(userId);
};

// Apakah URL ini hasil balik dari tautan auth (PKCE `?code=` atau implicit
// `#access_token=`)? Dipakai untuk MENAHAN pull/reload saat bootstrap: reload
// di tengah penukaran kode bisa menghapus event PASSWORD_RECOVERY (kode
// sekali-pakai sudah terbakar) → form sandi baru tak pernah muncul.
export const isAuthCallbackUrl = (href) => {
  try {
    const u = new URL(String(href));
    if (u.searchParams.has('code')) return true;
    const hash = new URLSearchParams(u.hash.replace(/^#/, ''));
    return hash.has('access_token') || hash.has('error') || hash.has('error_description');
  } catch {
    return false;
  }
};

// Kalau tautan auth GAGAL (kadaluarsa / sudah dipakai / ditolak), Supabase
// mengembalikan pesan error di URL. Tanpa dibaca, user mendarat diam-diam di
// beranda dan mengira fiturnya rusak — persis keluhan "jalan buntu" di BUG 1.
// → string pesan, atau null kalau tidak ada error.
export const authCallbackError = (href) => {
  try {
    const u = new URL(String(href));
    const hash = new URLSearchParams(u.hash.replace(/^#/, ''));
    const pick = (k) => u.searchParams.get(k) || hash.get(k);
    const desc = pick('error_description');
    const code = pick('error_code') || pick('error');
    if (!desc && !code) return null;
    // Kode yang paling sering muncul → kalimat yang bisa ditindaklanjuti.
    if (/expired|otp_expired/i.test(`${code} ${desc}`)) {
      return 'Tautan sudah kadaluarsa atau sudah pernah dipakai. Minta tautan baru.';
    }
    if (/access_denied/i.test(`${code}`)) return 'Tautan ditolak. Minta tautan baru.';
    return String(desc || code).replace(/\+/g, ' ');
  } catch {
    return null;
  }
};
