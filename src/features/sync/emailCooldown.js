// ─────────────────────────────────────────────────────────────────────────────
// emailCooldown.js — rem & tampilan kuota email SEBELUM user menekan kirim.
//
// Masalah yang dicegah: Supabase tier gratis hanya mengizinkan ~2–4 email/jam.
// Dulu user baru tahu setelah kena 429 — pesannya muncul sebagai kegagalan, dan
// user mengira fiturnya rusak. Di sini hitungannya disimpan per-perangkat, jadi
// UI bisa menampilkan "sudah kirim N, sisa M" dan sisa detik jeda SEBELUM klik.
//
// Ini BUKAN pengaman keamanan, hanya cermin kebiasaan lokal (server tetap punya
// batasnya sendiri). Karena itu fail-open: storage kosong → semua boleh.
//
// MURNI: `storage` + waktu disuntik → bisa dites `node --test`.
// ─────────────────────────────────────────────────────────────────────────────

export const EMAIL_LOG_KEY = 'sync_email_log_v1';
export const EMAIL_COOLDOWN_MS = 60 * 1000;   // jeda antar-klik (klien)
export const EMAIL_HOURLY_LIMIT = 4;          // ~batas nyata tier gratis
const HOUR = 60 * 60 * 1000;

const readLog = (storage) => {
  try {
    const raw = JSON.parse(storage?.getItem(EMAIL_LOG_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((t) => Number.isFinite(Number(t))).map(Number) : [];
  } catch { return []; }
};

const writeLog = (storage, list) => {
  try { storage?.setItem(EMAIL_LOG_KEY, JSON.stringify(list)); } catch { /* noop */ }
};

// Catat satu email terkirim (dipanggil HANYA setelah kirim sukses).
export const markEmailSent = (storage, now = Date.now()) => {
  if (!storage) return;
  const list = readLog(storage).filter((t) => now - t < HOUR);
  list.push(Number(now) || Date.now());
  writeLog(storage, list);
};

// → { sent, limit, remaining, retryInMs, blocked }
//   blocked = true → jangan tampilkan tombol kirim sebagai aktif.
export const emailQuota = (
  storage, now = Date.now(), { limit = EMAIL_HOURLY_LIMIT, cooldownMs = EMAIL_COOLDOWN_MS } = {},
) => {
  const list = readLog(storage).filter((t) => now - t < HOUR);
  // Buang yang kadaluarsa supaya storage tidak menumpuk.
  if (storage && list.length !== readLog(storage).length) writeLog(storage, list);

  const last = list.length ? list[list.length - 1] : 0;
  const retryInMs = last ? Math.max(0, cooldownMs - (now - last)) : 0;
  const sent = list.length;
  const remaining = Math.max(0, limit - sent);
  return {
    sent,
    limit,
    remaining,
    retryInMs,
    blocked: retryInMs > 0 || remaining <= 0,
  };
};

// Sisa detik untuk hitung-mundur di UI (0 = boleh kirim).
export const retrySeconds = (storage, now = Date.now(), opts) =>
  Math.ceil(emailQuota(storage, now, opts).retryInMs / 1000);

export const resetEmailLog = (storage) => {
  try { storage?.removeItem(EMAIL_LOG_KEY); } catch { /* noop */ }
};
