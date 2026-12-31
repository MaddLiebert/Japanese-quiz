// ─────────────────────────────────────────────────────────────────────────────
// SyncContext.jsx — akun + sinkronisasi progres + leaderboard.
//
// Model akun: ANONIM per-device (Supabase Anonymous Sign-In). Bisa di-upgrade ke
// email tanpa kehilangan progres (identitas anonim ditautkan).
//
// Alur sync (tanpa mengedit ProgressContext — lihat storageBus.js):
//   1. Pastikan ada sesi (anon) → kalau sync diaktifkan & sudah ada data lokal.
//   2. Saat halaman dibuka: PULL baris remote → merge (merge.js) → kalau remote
//      menang, tulis ke localStorage + reload agar UI memuat data terbaru.
//   3. Setiap key sync berubah (storageBus) → tandai "dirty" → PUSH (debounce).
//   4. Interval berkala + saat tab kembali fokus → push kalau dirty.
//
// ── PENGAMAN KUOTA (tier GRATIS Vercel + Supabase) ──────────────────────────
// Semua request lewat rem di rateLimit.js supaya TIDAK meledak:
//   • Kuota HARIAN per-perangkat (write/read/auth) — fail-open, jaring terakhir.
//   • Jeda MINIMUM antar tulis (15 dtk) → main kuis tidak jadi ratusan upsert.
//   • BACKOFF eksponensial saat gagal beruntun (bukan hammering tiap 60 dtk).
//   • GUARD reload-loop → merge yang salah tidak memicu badai reload/request.
// ─────────────────────────────────────────────────────────────────────────────

import { createContext, useContext, useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { onStorageChange } from './storageBus';
import {
  readBundle, writeBundle, touchMeta, ENABLED_KEY, SYNCED_KEYS, META_KEY,
} from './syncStore';
import { mergeBundles } from './merge';
import { createSingleFlight } from './singleFlight';
import {
  consume, writeCooldown, markWrite, backoffDelay, canReload, markReload, quotaSummary,
} from './rateLimit';
import {
  isRecoveryPending, markRecovery, clearRecovery, isAuthCallbackUrl, authCallbackError,
  validateNewPassword,
} from './recovery';
import { resolveAuthRedirect } from './redirect';
import { accountKind, canLinkEmail, isEmailAccount, isDifferentAccount, pendingEmail } from './accountMode';

const SyncContext = createContext(null);

export const useSync = () => {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error('useSync must be used within a SyncProvider');
  return ctx;
};

const PUSH_DEBOUNCE_MS = 4000;      // jeda setelah perubahan terakhir
const PERIODIC_MS = 60000;          // push berkala kalau masih dirty
const SIGNED_IN_FLAG = 'sync_was_signed_in_v1';

const storage = () => {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
};

// Buat/segarkan sesi anonim — PALING BANYAK satu kali bersamaan.
// `signInAnonymously` bikin USER BARU tiap panggilan (tidak idempoten): tanpa
// penjaga, React StrictMode (mount ganda di dev) atau klik ganda bikin 2 akun
// → 2 baris leaderboard. Single-flight → panggilan kedua berbagi hasil yang sama.
const ensureAnonSession = createSingleFlight(async () => {
  const existing = (await supabase.auth.getSession()).data.session;
  if (existing) return existing;
  const aq = consume(storage(), 'auth');
  if (!aq.ok) return null;
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return data.session || null;
});

export function SyncProvider({ children }) {
  const [ready, setReady] = useState(!isSupabaseConfigured); // siap = tidak ada Supabase
  const [enabled, setEnabled] = useState(false);
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('idle'); // idle|syncing|synced|offline|error|quota
  const [lastSyncedAt, setLastSyncedAt] = useState(0);
  // true = sesi ini berasal dari tautan reset sandi → WAJIB ganti sandi dulu.
  const [recovery, setRecovery] = useState(false);
  // Pesan kalau tautan auth GAGAL (kadaluarsa / sudah dipakai). Tanpa ini user
  // mendarat diam-diam dan mengira tombolnya rusak.
  const [linkError, setLinkError] = useState(null);

  const dirtyRef = useRef(false);
  const pushTimerRef = useRef(null);
  const busyRef = useRef(false);
  const enabledRef = useRef(false);
  const userRef = useRef(null);
  const failRef = useRef(0);         // gagal beruntun → dasar backoff
  const lastFailAtRef = useRef(0);
  const schedulePushRef = useRef(null); // diisi di bawah (hindari siklus dependensi)
  // true = signInWithPassword sedang berjalan → listener onAuthStateChange jangan
  // pull+merge sendiri (pemanggil yang atur, supaya ganti akun bisa bersihkan
  // progres lokal akun lama DULU sebelum merge).
  const suppressAuthEventRef = useRef(false);

  useEffect(() => { enabledRef.current = enabled; }, [enabled]);
  useEffect(() => { userRef.current = user; }, [user]);

  // Hapus semua progres LOKAL (bundle + meta). Dipakai saat GANTI AKUN: data
  // akun lama tidak boleh ikut ter-merge ke akun baru. Semua sinkron → aman
  // dipanggil di tengah alur async.
  // `username` SENGAJA dipertahankan: itu nama panggilan perangkat (bukan
  // progres). Kalau ikut dihapus, FirstRunGate ("pilih cara masuk") muncul
  // lagi di tengah alur ganti akun.
  const clearLocalProgress = useCallback(() => {
    const s = storage();
    if (!s) return;
    for (const k of SYNCED_KEYS) {
      if (k === 'username') continue;
      try { s.removeItem(k); } catch { /* noop */ }
    }
    // removeItem memicu storageBus → schedulePush (dirty + timer + touchMeta).
    // Bersihkan SETELAH loop supaya tidak ada push data kosong ke cloud.
    clearTimeout(pushTimerRef.current);
    dirtyRef.current = false;
    try { s.removeItem(META_KEY); } catch { /* noop */ }
  }, []);

  // Reload aman: hanya kalau guard mengizinkan (cegah reload-loop = badai request).
  const safeReload = useCallback(() => {
    const s = storage();
    if (canReload(s)) {
      markReload(s);
      window.location.reload();
      return true;
    }
    return false; // dalam jeda → lewati reload, cukup andalkan state lokal
  }, []);

  // Push bundle lokal → tabel profiles. Bump updatedAt dulu (data kita = terbaru).
  const pushNow = useCallback(async (opts = {}) => {
    if (!enabledRef.current || !userRef.current || busyRef.current) return { ok: false };

    // 1) Backoff setelah gagal beruntun.
    const wait = backoffDelay(failRef.current);
    if (wait > 0 && Date.now() - lastFailAtRef.current < wait) {
      return { ok: false, reason: 'backoff' };
    }

    // 2) Jeda minimum antar tulis (kecuali dipaksa, mis. user klik manual).
    const cd = writeCooldown(storage());
    if (cd > 0 && !opts.force) {
      schedulePushRef.current?.(cd + 500); // coba lagi setelah jeda
      return { ok: false, reason: 'cooldown' };
    }

    // 3) Kuota harian (jaring terakhir).
    const q = consume(storage(), 'write');
    if (!q.ok) {
      setStatus('quota');
      return { ok: false, reason: 'quota' };
    }

    busyRef.current = true;
    setStatus('syncing');
    try {
      touchMeta();
      const bundle = readBundle();
      const { bundleToProfile } = await import('./syncStore');
      const row = bundleToProfile(bundle, userRef.current.id);
      const { error } = await supabase.from('profiles').upsert(row, { onConflict: 'id' });
      if (error) throw error;
      markWrite(storage());
      failRef.current = 0;
      dirtyRef.current = false;
      setLastSyncedAt(Date.now());
      setStatus('synced');
      return { ok: true };
    } catch (e) {
      failRef.current += 1;
      lastFailAtRef.current = Date.now();
      setStatus('error');
      // biarkan dirty=true → dicoba lagi (dengan backoff) di interval berikutnya
      return { ok: false, reason: 'error', message: String(e?.message || e) };
    } finally {
      busyRef.current = false;
    }
  }, []);

  const schedulePush = useCallback((delay = PUSH_DEBOUNCE_MS) => {
    if (!enabledRef.current || !userRef.current) return;
    dirtyRef.current = true;
    // Tandai bundle lokal lebih baru SEKARANG, bukan hanya saat push sukses.
    // Tanpa ini: edit offline → push gagal → tutup tab → buka lagi → pull
    // melihat remote `updatedAt` lebih baru → perubahan lokal tertimpa.
    touchMeta();
    clearTimeout(pushTimerRef.current);
    pushTimerRef.current = setTimeout(() => { pushNow(); }, delay);
  }, [pushNow]);

  // Simpan ref agar pushNow bisa menjadwalkan ulang tanpa siklus dependensi.
  useEffect(() => { schedulePushRef.current = schedulePush; }, [schedulePush]);

  // Pull remote → merge → tulis lokal. Return true kalau data lokal diganti remote.
  const pullAndMerge = useCallback(async () => {
    if (!userRef.current) return false;
    const q = consume(storage(), 'read');
    if (!q.ok) { setStatus('quota'); return false; }
    setStatus('syncing');
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userRef.current.id)
        .maybeSingle();
      if (error) throw error;

      const local = readBundle();
      if (!data) {
        // Belum ada baris remote → push data lokal.
        busyRef.current = false;
        await pushNow({ force: true });
        return false;
      }

      const { profileToBundle } = await import('./syncStore');
      const remote = profileToBundle(data);
      const { winner, bundle } = mergeBundles(local, remote);

      if (winner === 'remote') {
        writeBundle(localStorage, bundle);
        touchMeta(localStorage, bundle.updatedAt || Date.now());
        return true; // pemanggil sebaiknya reload (lewat guard)
      }

      // lokal menang / seri → pastikan remote ikut (kalau seri & berbeda, dorong lokal).
      dirtyRef.current = true;
      busyRef.current = false;
      await pushNow({ force: true });
      setLastSyncedAt(Date.now());
      setStatus('synced');
      return false;
    } catch (e) {
      failRef.current += 1;
      lastFailAtRef.current = Date.now();
      setStatus('error');
      return false;
    } finally {
      busyRef.current = false;
    }
  }, [pushNow]);

  // ── Bootstrap: sesi + pull awal ────────────────────────────────────────────
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let alive = true;

    // Balik dari tautan email (reset sandi / magic link)? Kalau ya, JANGAN pull
    // + reload: penukaran kode PKCE sekali-pakai sedang berjalan dan reload di
    // tengahnya bisa membuang event PASSWORD_RECOVERY → form sandi baru tak
    // pernah muncul. onAuthStateChange yang menangani sisanya.
    const href = typeof location !== 'undefined' ? location.href : '';
    const returningFromLink = isAuthCallbackUrl(href);
    // Tautan kadaluarsa/sudah dipakai → beri tahu, jangan diam.
    if (returningFromLink) {
      const err = authCallbackError(href);
      if (err) setLinkError(err);
    }

    (async () => {
      // Status sync tersimpan (default: aktif kalau sudah pernah main / sudah login).
      const stored = localStorage.getItem(ENABLED_KEY);
      const hasLocalData = (() => {
        try { return Boolean(localStorage.getItem('user_progress_v2')); } catch { return false; }
      })();
      const wasSignedIn = localStorage.getItem(SIGNED_IN_FLAG) === '1';
      const initialEnabled = stored == null ? (hasLocalData || wasSignedIn) : stored === '1';

      // Ambil/segarkan sesi anonim kalau perlu (single-flight → tak dobel).
      let session = (await supabase.auth.getSession()).data.session;
      // Di tengah alur reset, JANGAN bikin sesi anonim baru: identitas anonim
      // akan menimpa sesi pemulihan yang baru saja dibuat dari tautan email.
      if (!session && !returningFromLink && (initialEnabled || hasLocalData)) {
        try {
          session = await ensureAnonSession();
        } catch { /* offline → coba lagi nanti */ }
      }

      if (!alive) return;
      userRef.current = session?.user || null;
      setUser(session?.user || null);
      setEnabled(initialEnabled);
      enabledRef.current = initialEnabled;

      // Masih dalam alur reset (mis. halaman ter-reload di tengah jalan)?
      if (isRecoveryPending(storage(), session?.user?.id)) setRecovery(true);

      setReady(true);

      if (returningFromLink) return; // serahkan ke onAuthStateChange

      if (initialEnabled && session) {
        localStorage.setItem(SIGNED_IN_FLAG, '1');
        const changed = await pullAndMerge();
        if (alive && changed) safeReload();
      }
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((evt, session) => {
      userRef.current = session?.user || null;
      setUser(session?.user || null);

      // Klik tautan reset sandi → tandai, JANGAN perlakukan sebagai login biasa.
      // Tanpa ini user "masuk" tapi sandi lama tetap berlaku (jalan buntu).
      if (evt === 'PASSWORD_RECOVERY') {
        markRecovery(storage(), session?.user?.id);
        setRecovery(true);
        setReady(true);
        return;
      }

      // Balik dari login Google (OAuth) → sesi baru muncul di sini.
      // Aktifkan sync + tarik progres akun itu (merge), lalu reload bila perlu.
      const u = session?.user;
      const isAnonUser = u && (u.is_anonymous === true || (u.is_anonymous == null && !u.email));
      if (u && !isAnonUser && (evt === 'SIGNED_IN' || evt === 'USER_UPDATED')) {
        // signInWithPassword sedang mengurus sendiri (bersihkan progres akun
        // lama dulu bila ganti akun) → jangan pull dobel di sini.
        if (suppressAuthEventRef.current) return;
        // Masih dalam alur reset → jangan aktifkan sync dulu; tunggu sandi baru.
        if (isRecoveryPending(storage(), u.id)) {
          setRecovery(true);
          setReady(true);
          return;
        }
        localStorage.setItem(ENABLED_KEY, '1');
        localStorage.setItem(SIGNED_IN_FLAG, '1');
        enabledRef.current = true;
        setEnabled(true);
        pullAndMerge().then((changed) => { if (alive && changed) safeReload(); }).catch(() => {});
      }
    });

    return () => { alive = false; sub?.subscription?.unsubscribe?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Push otomatis: storageBus (perubahan lokal) + interval + fokus tab ──────
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const off = onStorageChange(() => schedulePush());
    const onFocus = () => { if (dirtyRef.current) pushNow(); };
    const onVisible = () => { if (document.visibilityState === 'visible' && dirtyRef.current) pushNow(); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    const iv = setInterval(() => { if (dirtyRef.current) pushNow(); }, PERIODIC_MS);
    return () => {
      off();
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(iv);
      clearTimeout(pushTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Aksi publik ────────────────────────────────────────────────────────────
  const enableSync = useCallback(async () => {
    if (!isSupabaseConfigured) return { ok: false, reason: 'unconfigured' };
    try {
      let session = (await supabase.auth.getSession()).data.session;
      if (!session) {
        const aq = consume(storage(), 'auth');
        if (!aq.ok) return { ok: false, reason: 'quota' };
        session = await ensureAnonSession();
        if (!session) return { ok: false, reason: 'quota' };
      }
      localStorage.setItem(ENABLED_KEY, '1');
      localStorage.setItem(SIGNED_IN_FLAG, '1');
      enabledRef.current = true;
      setEnabled(true);
      userRef.current = session?.user || null;
      setUser(session?.user || null);
      await pushNow({ force: true });
      return { ok: true };
    } catch (e) {
      setStatus('error');
      return { ok: false, reason: 'auth', message: String(e?.message || e) };
    }
  }, [pushNow]);

  const disableSync = useCallback(() => {
    localStorage.setItem(ENABLED_KEY, '0');
    enabledRef.current = false;
    setEnabled(false);
    clearTimeout(pushTimerRef.current);
    dirtyRef.current = false;
    setStatus('idle');
  }, []);

  // Sync manual: tarik remote → merge; kalau remote menang, reload (lewat guard).
  const syncNow = useCallback(async () => {
    if (!isSupabaseConfigured || !userRef.current) return { ok: false, reason: 'no-user' };
    const changed = await pullAndMerge();
    if (changed) safeReload();
    return { ok: true, changed };
  }, [pullAndMerge, safeReload]);

  // Masuk ke akun yang sudah ada (email + password).
  //
  // Dua kasus:
  //   • TAMU → login ke akun email: progres tamu di-merge ke akun itu (tidak
  //     hilang). Ini jalur "naik kelas" / buka akun di perangkat lain.
  //   • GANTI AKUN (sesi sekarang milik email lain): progres lokal akun lama
  //     DIBUANG dulu — kalau tidak, data akun lama ikut ter-merge ke akun baru.
  //     Setelah itu pull murni dari cloud akun baru.
  const signInWithPassword = useCallback(async (email, password) => {
    if (!isSupabaseConfigured) return { ok: false, reason: 'unconfigured' };
    const prev = userRef.current;
    const switching = isEmailAccount(prev);
    suppressAuthEventRef.current = true;
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: String(email).trim(), password,
      });
      if (error) throw error;
      localStorage.setItem(ENABLED_KEY, '1');
      localStorage.setItem(SIGNED_IN_FLAG, '1');
      enabledRef.current = true;
      setEnabled(true);
      userRef.current = data?.user || null;
      setUser(data?.user || null);
      if (switching && isDifferentAccount(prev, data?.user)) {
        clearLocalProgress();
      }
      const changed = await pullAndMerge();
      if (changed) safeReload();
      return { ok: true, changed };
    } catch (e) {
      return { ok: false, reason: 'auth', message: String(e?.message || e) };
    } finally {
      suppressAuthEventRef.current = false;
    }
  }, [pullAndMerge, safeReload, clearLocalProgress]);

  // Daftar / amankan progres: kalau ada sesi (anonim) → TAUTKAN email+password ke
  // akun itu (progres TETAP, jadi akun tetap sama); kalau tidak ada sesi → akun baru.
  //
  // ATURAN TAMU→EMAIL: updateUser({ email }) HANYA untuk TAMU. Kalau sesi ini
  // sudah akun email (punya email), updateUser({ email }) = GANTI email dan
  // Supabase mengirim "Confirm your new email address" — bukan tautan masuk.
  // Jadi akun email yang mau pindah akun harus lewat signInWithPassword.
  const registerWithPassword = useCallback(async (email, password) => {
    if (!isSupabaseConfigured) return { ok: false, reason: 'unconfigured' };
    try {
      if (userRef.current && canLinkEmail(userRef.current)) {
        const { data, error } = await supabase.auth.updateUser({
          email: String(email).trim(), password,
        });
        if (error) throw error;
        // Simpan user terbaru → `new_email` terisi → UI bisa bilang
        // "cek inbox, klik tautannya" (akun BELUM jadi email sebelum diklik).
        if (data?.user) { userRef.current = data.user; setUser(data.user); }
        return { ok: true, linked: true, email: String(email).trim() };
      }
      if (isEmailAccount(userRef.current)) {
        return { ok: false, reason: 'already-signed-in' };
      }
      const { error } = await supabase.auth.signUp({
        email: String(email).trim(), password,
      });
      if (error) throw error;
      return { ok: true, linked: false };
    } catch (e) {
      return { ok: false, reason: 'auth', message: String(e?.message || e) };
    }
  }, []);

  // Alamat balik untuk tautan email (reset sandi / magic link / OAuth).
  // `VITE_SITE_URL` menang atas origin sekarang — lihat redirect.js: app yang
  // dibuka dari localhost tidak boleh mengirim tautan ke localhost, karena
  // tautan itu tidak bisa diklik dari HP dan user menyimpulkan fiturnya rusak.
  // useMemo: nilainya konstan selama sesi, jadi aman dipakai di dependency
  // array useCallback tanpa memicu pembuatan ulang fungsi tiap render.
  const redirectInfo = useMemo(() => resolveAuthRedirect({
    siteUrl: import.meta.env?.VITE_SITE_URL,
    origin: typeof location !== 'undefined' ? location.origin : undefined,
  }), []);

  // Kirim tautan reset password ke email (butuh email asli).
  const resetPassword = useCallback(async (email) => {
    if (!isSupabaseConfigured) return { ok: false, reason: 'unconfigured' };
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        String(email).trim(), { redirectTo: redirectInfo.url },
      );
      if (error) throw error;
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: 'auth', message: String(e?.message || e) };
    }
  }, [redirectInfo]);

  // Login dengan Google (OAuth). Progres TIDAK hilang:
  //   • sudah ada sesi (anonim) → TAUTKAN identitas Google ke akun itu
  //     (linkIdentity) → akun yang sama bisa dibuka di perangkat/domain lain.
  //   • belum ada sesi → sign-in Google biasa.
  // Catatan: redirect kembali ke origin ini. Token dibaca karena
  // supabaseClient memakai detectSessionInUrl: true.
  const signInWithGoogle = useCallback(async () => {
    if (!isSupabaseConfigured) return { ok: false, reason: 'unconfigured' };
    const redirectTo = redirectInfo.url;
    const q = consume(storage(), 'auth');
    if (!q.ok) return { ok: false, reason: 'quota' };
    try {
      if (userRef.current) {
        const { error } = await supabase.auth.linkIdentity({
          provider: 'google',
          options: { redirectTo },
        });
        if (error) throw error;
        return { ok: true, linked: true };
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      if (error) throw error;
      return { ok: true, linked: false };
    } catch (e) {
      return { ok: false, reason: 'oauth', message: String(e?.message || e) };
    }
  }, [redirectInfo]);

  // ── LOGIN LEWAT TAUTAN EMAIL (magic link) — GANTI Google OAuth ─────────────
  // Supabase kirim TAUTAN MASUK ke inbox Gmail user; user klik → langsung masuk.
  // TIDAK perlu sandi Gmail, TIDAK perlu Google Cloud Console / OAuth client.
  // Kalau sudah ada sesi TAMU → tautkan email ke akun itu (updateUser) supaya
  // progres TIDAK hilang. Kalau sudah akun email → TIDAK boleh updateUser({ email })
  // (itu = ganti email, bukan tautan masuk) → minta user pakai "Ganti akun".
  // Kalau belum ada sesi → signInWithOtp (buat akun baru).
  const signInWithEmailLink = useCallback(async (email) => {
    if (!isSupabaseConfigured) return { ok: false, reason: 'unconfigured' };
    const clean = String(email).trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) {
      return { ok: false, reason: 'invalid-email' };
    }
    const redirectTo = redirectInfo.url;
    const q = consume(storage(), 'auth');
    if (!q.ok) return { ok: false, reason: 'quota' };
    try {
      if (userRef.current && canLinkEmail(userRef.current)) {
        // Tautkan email ke akun TAMU saat ini → progres tetap, akun jadi aman.
        const { data, error } = await supabase.auth.updateUser(
          { email: clean },
          { emailRedirectTo: redirectTo },
        );
        if (error) throw error;
        if (data?.user) { userRef.current = data.user; setUser(data.user); }
        return { ok: true, linked: true, email: clean };
      }
      if (isEmailAccount(userRef.current)) {
        return { ok: false, reason: 'already-signed-in' };
      }
      const { error } = await supabase.auth.signInWithOtp({
        email: clean,
        options: { emailRedirectTo: redirectTo, shouldCreateUser: true },
      });
      if (error) throw error;
      return { ok: true, linked: false, email: clean };
    } catch (e) {
      return { ok: false, reason: 'auth', message: String(e?.message || e) };
    }
  }, [redirectInfo]);

  // ── GANTI SANDI (alur "lupa sandi" + ganti sandi biasa) ─────────────────────
  // Dipanggil form sandi baru SETELAH user klik tautan reset. Selama belum
  // sukses, `recovery` tetap true sehingga app tidak dipakai seperti biasa.
  const updatePassword = useCallback(async (password, confirm) => {
    if (!isSupabaseConfigured) return { ok: false, reason: 'unconfigured' };
    const v = validateNewPassword(password, confirm);
    if (!v.ok) return { ok: false, reason: v.code };
    try {
      const { error } = await supabase.auth.updateUser({ password: String(password) });
      if (error) throw error;
      // Selesai: lepaskan penanda, baru boleh masuk app seperti biasa.
      clearRecovery(storage());
      setRecovery(false);
      const session = (await supabase.auth.getSession()).data.session;
      userRef.current = session?.user || null;
      setUser(session?.user || null);
      if (session?.user) {
        localStorage.setItem(ENABLED_KEY, '1');
        localStorage.setItem(SIGNED_IN_FLAG, '1');
        enabledRef.current = true;
        setEnabled(true);
        pullAndMerge().then((changed) => { if (changed) safeReload(); }).catch(() => {});
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: 'auth', message: String(e?.message || e) };
    }
  }, [pullAndMerge, safeReload]);

  // Batalkan alur reset (user menutup form). Sengaja TIDAK mengubah sandi —
  // hanya melepas penanda supaya user tidak terkunci di layar itu selamanya.
  const cancelRecovery = useCallback(() => {
    clearRecovery(storage());
    setRecovery(false);
  }, []);

  // ── GANTI EMAIL akun yang sudah punya email (BUG 4) ─────────────────────────
  // Dulu `updateUser({ email })` hanya dipakai untuk MENAUTKAN email ke akun
  // anonim. Kalau user salah ketik email saat daftar, akunnya terkunci tanpa
  // jalan keluar. Ini jalur gantinya (Supabase kirim konfirmasi ke email baru).
  const changeEmail = useCallback(async (email) => {
    if (!isSupabaseConfigured) return { ok: false, reason: 'unconfigured' };
    const clean = String(email).trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) return { ok: false, reason: 'invalid-email' };
    if (userRef.current?.email && userRef.current.email.toLowerCase() === clean.toLowerCase()) {
      return { ok: false, reason: 'same-email' };
    }
    const q = consume(storage(), 'auth');
    if (!q.ok) return { ok: false, reason: 'quota' };
    try {
      const { error } = await supabase.auth.updateUser(
        { email: clean },
        { emailRedirectTo: redirectInfo.url },
      );
      if (error) throw error;
      return { ok: true, email: clean };
    } catch (e) {
      return { ok: false, reason: 'auth', message: String(e?.message || e) };
    }
  }, [redirectInfo]);

  // ── KIRIM ULANG VERIFIKASI EMAIL (BUG 5) ────────────────────────────────────
  // Kalau "Confirm email" ON di Supabase, user bisa masuk tapi bingung kenapa
  // sebagian fitur diam. UI menampilkan badge + tombol ini.
  const resendVerification = useCallback(async () => {
    if (!isSupabaseConfigured) return { ok: false, reason: 'unconfigured' };
    const email = userRef.current?.email;
    if (!email) return { ok: false, reason: 'no-email' };
    const q = consume(storage(), 'auth');
    if (!q.ok) return { ok: false, reason: 'quota' };
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: redirectInfo.url },
      });
      if (error) throw error;
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: 'auth', message: String(e?.message || e) };
    }
  }, [redirectInfo]);

  // Keluar / ganti akun. Progres LOKAL ikut dibuang: setelah keluar, device
  // kembali jadi TAMU baru (sesi anonim baru di bootstrap). Tanpa pembersihan,
  // data akun email lama akan ter-push ke akun tamu baru → nyampur.
  // (Progres akun email aman di cloud — masuk lagi dengan email itu → pull.)
  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    try { await supabase.auth.signOut(); } catch { /* noop */ }
    localStorage.removeItem(SIGNED_IN_FLAG);
    clearLocalProgress();
    userRef.current = null;
    setUser(null);
    // Tetap `enabled` (device ini masih ingin sync); sesi anonim baru dibuat
    // otomatis pada bootstrap berikutnya.
  }, [clearLocalProgress]);

  // Ringkasan kuota harian untuk ditampilkan di Settings.
  const getQuota = useCallback(() => quotaSummary(storage()), []);

  // ── KIRIM ULANG TAUTAN KONFIRMASI EMAIL (tamu yang baru daftar email) ────────
  // Tamu yang sudah updateUser({ email }) punya `new_email` terisi tapi
  // `email` masih kosong + is_anonymous masih true. Tautan di inbox harus
  // diklik dulu. Kalau email hilang/expired, ini jalur kirim ulang.
  // Supabase: resend({ type: 'email_change' }) → kirim ulang ke new_email.
  const resendPendingEmail = useCallback(async () => {
    if (!isSupabaseConfigured) return { ok: false, reason: 'unconfigured' };
    const pending = pendingEmail(userRef.current);
    if (!pending) return { ok: false, reason: 'no-pending' };
    const q = consume(storage(), 'auth');
    if (!q.ok) return { ok: false, reason: 'quota' };
    try {
      const { error } = await supabase.auth.resend({
        type: 'email_change',
        email: pending,
        options: { emailRedirectTo: redirectInfo.url },
      });
      if (error) throw error;
      return { ok: true, email: pending };
    } catch (e) {
      return { ok: false, reason: 'auth', message: String(e?.message || e) };
    }
  }, [redirectInfo]);

  const clearLinkError = useCallback(() => setLinkError(null), []);

  // "Belum aman" = belum ada sesi sama sekali ATAU sesi masih anonim.
  // Dipakai UI untuk menampilkan form login (magic link). Kalau user null
  // (sync belum aktif), tetap tampilkan form supaya user bisa langsung masuk.
  const kind = accountKind(user);
  const isAnon = kind !== 'email';
  const isSignedIn = kind === 'email';
  const isGuest = kind === 'guest';
  // Tamu yang sudah minta tautan konfirmasi email tapi belum klik inbox.
  const pending = pendingEmail(user);

  const value = {
    ready, enabled, status, lastSyncedAt,
    user, isAnon, isSignedIn, isGuest,
    pendingEmail: pending,
    configured: isSupabaseConfigured,
    enableSync, disableSync, syncNow,
    registerWithPassword, signInWithPassword, resetPassword,
    signInWithGoogle, signInWithEmailLink,
    signOut, getQuota, resendPendingEmail,
    // Alur lupa sandi: sesi hasil tautan reset WAJIB ganti sandi dulu.
    recovery, updatePassword, cancelRecovery,
    // Ganti email (salah ketik saat daftar) + kirim ulang verifikasi.
    changeEmail, resendVerification,
    // Alamat balik tautan email + peringatan kalau masih localhost.
    redirect: redirectInfo,
    // Tautan auth gagal (kadaluarsa/dipakai) → UI menampilkan pesan jelas.
    linkError, clearLinkError,
  };

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export default SyncProvider;
