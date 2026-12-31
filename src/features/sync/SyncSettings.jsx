import { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useSync } from './SyncContext';
import { AuthModal } from './AuthModal';
import { emailQuota } from './emailCooldown';

// 同期 — kartu "Akun & Sinkronisasi" untuk halaman Pengaturan.
// Jalur utama: sinkron TANPA akun (anonim per-device). Akun email opsional,
// dipakai hanya kalau mau buka progres di perangkat lain.
export function SyncSettings() {
  const { language } = useLanguage();
  const id = language === 'id';
  const {
    configured, enabled, status, lastSyncedAt, user, isSignedIn, pendingEmail,
    enableSync, disableSync, syncNow, signOut, getQuota,
    changeEmail, resendVerification, resendPendingEmail, redirect,
  } = useSync();

  const [modalOpen, setModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState('signin');
  const [busy, setBusy] = useState(false);
  const quota = getQuota ? getQuota() : null;

  // Buka popup auth di tab tertentu: tamu → 'register' (buat akun email),
  // akun email → 'signin' (masuk akun lain).
  const openAuth = (tab = 'signin') => { setAuthTab(tab); setModalOpen(true); };

  // ── Ganti email (BUG 4) ── akun yang sudah punya email tapi salah ketik.
  const [emailOpen, setEmailOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailNote, setEmailNote] = useState(null);
  // ── Verifikasi email (BUG 5) ──
  const [verifyNote, setVerifyNote] = useState(null);
  const emailUnverified = Boolean(user?.email && user?.email_confirmed_at === null);
  // Kuota email lokal (BUG 3): tampilkan sisa SEBELUM user menekan kirim.
  const mailQuota = emailQuota(typeof localStorage !== 'undefined' ? localStorage : null);
  const redirectIsLocal = Boolean(redirect?.local);

  const statusLabel = {
    idle: id ? 'Nonaktif' : 'Off',
    syncing: id ? 'Menyinkron…' : 'Syncing…',
    synced: id ? 'Tersinkron' : 'Synced',
    offline: id ? 'Luring' : 'Offline',
    error: id ? 'Gagal (dicoba ulang otomatis)' : 'Error (auto-retrying)',
    quota: id ? 'Kuota harian tercapai' : 'Daily quota reached',
  }[status] || status;

  const lastLabel = lastSyncedAt ? new Date(lastSyncedAt).toLocaleString() : '—';

  // Aktifkan sync TANPA akun: bikin sesi anonim → progres masuk cloud.
  const doAnonymous = async () => {
    setBusy(true);
    await enableSync();
    setBusy(false);
  };

  const doSyncNow = async () => {
    setBusy(true);
    await syncNow();
    setBusy(false);
  };

  return (
    <div className="border-[3px] border-sumi/20 bg-kinari p-6">
      <div className="flex items-center justify-between gap-4 mb-1">
        <label className="block text-[10px] uppercase tracking-[0.3em] font-bold text-sumi/60">
          {id ? 'Akun & Sinkronisasi' : 'Account & Sync'}
        </label>
        <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-sumi/50">同期</span>
      </div>
      <p className="text-xs text-sumi/70 font-semibold mb-4">
        {id
          ? 'Simpan progres ke cloud & ikut papan peringkat. Tidak perlu daftar atau email.'
          : 'Back up progress to the cloud & join the leaderboard. No sign-up or email needed.'}
      </p>

      {!configured ? (
        <div className="border-[3px] border-sumi/20 bg-kinari-light p-4 text-xs font-bold text-sumi/60">
          {id
            ? 'Backend belum dikonfigurasi (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY). Lihat supabase/schema.sql & .env.example.'
            : 'Backend not configured (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY). See supabase/schema.sql & .env.example.'}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Status baris */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="border-[3px] border-sumi/20 bg-kinari-light px-4 py-3">
              <span className="text-[9px] uppercase tracking-[0.25em] font-bold text-sumi/50 block">
                {id ? 'Status' : 'Status'}
              </span>
              <span className="text-sm font-black text-sumi">{statusLabel}</span>
            </div>
            <div className="border-[3px] border-sumi/20 bg-kinari-light px-4 py-3">
              <span className="text-[9px] uppercase tracking-[0.25em] font-bold text-sumi/50 block">
                {id ? 'Terakhir sync' : 'Last synced'}
              </span>
              <span className="text-sm font-black text-sumi">{lastLabel}</span>
            </div>
          </div>

          {/* Peringatan redirect (BUG 2): app dibuka dari localhost → tautan
              email akan mengarah ke localhost dan tak bisa diklik dari HP.
              Ini setelan dashboard (Site URL) + env VITE_SITE_URL, bukan bug
              kode — jadi lebih baik diberitahu terus terang daripada diam. */}
          {redirectIsLocal && (
            <div className="border-[3px] border-shu/50 bg-shu/5 p-3">
              <p className="text-[10px] font-black uppercase tracking-[0.15em] text-shu mb-1">
                {id ? 'Tautan email akan mengarah ke localhost' : 'Email links will point to localhost'}
              </p>
              <p className="text-[10px] font-semibold text-sumi/60 leading-relaxed">
                {id
                  ? 'Kamu membuka app dari localhost. Tautan reset/masuk yang dikirim lewat email tidak akan bisa dibuka dari HP. Untuk uji coba, isi VITE_SITE_URL dengan alamat produksi (mis. https://domainmu) lalu redeploy.'
                  : 'You are viewing the app on localhost. Reset/sign-in links sent by email will not open on a phone. For testing, set VITE_SITE_URL to your production address (e.g. https://yourdomain) and redeploy.'}
              </p>
            </div>
          )}

          {/* ── 1. Sync belum aktif: dorong aktifkan (tanpa akun) ── */}
          {!enabled && (
            <div className="border-t-[3px] border-sumi/10 pt-4">
              <label className="block text-[10px] uppercase tracking-[0.25em] font-bold text-sumi/60 mb-2">
                {id ? 'Simpan Progres ke Cloud' : 'Save Progress to Cloud'}
              </label>
              <p className="text-[11px] text-sumi/60 font-semibold mb-3 leading-relaxed">
                {id
                  ? 'Sekali klik, langsung jalan — tanpa daftar, tanpa email. Progresmu tersimpan ke cloud otomatis.'
                  : 'One click and it just works — no sign-up, no email. Your progress is saved to the cloud automatically.'}
              </p>

              <button
                type="button"
                onClick={doAnonymous}
                disabled={busy}
                className="w-full sm:w-auto py-3 px-6 border-[3px] border-sumi font-black text-xs uppercase tracking-widest bg-ai text-kinari-light shadow-[3px_3px_0_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0_0_#1a1a1a] transition-all disabled:opacity-50 cursor-pointer"
              >
                {busy ? (id ? 'Mengaktifkan…' : 'Enabling…') : (id ? '⚡ Aktifkan Sinkronisasi' : '⚡ Enable Sync')}
              </button>

              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="text-[10px] uppercase tracking-[0.15em] font-bold text-sumi/50 hover:text-shu underline cursor-pointer"
                >
                  {id ? 'Sudah punya akun? Masuk / daftar' : 'Already have an account? Sign in / sign up'}
                </button>
              </div>

              <p className="text-[10px] text-sumi/40 font-semibold mt-3 leading-relaxed">
                {id
                  ? 'Tanpa akun, progres terikat ke perangkat ini. Mau dibuka di HP/laptop lain? Bikin akun kapan saja (opsional).'
                  : 'Without an account, progress is tied to this device. Want it on another phone/laptop? Create an account anytime (optional).'}
              </p>
            </div>
          )}

          {/* ── 2. Aktif tapi masih tamu (anonim) ── */}
          {enabled && !isSignedIn && (
            <div className="border-t-[3px] border-sumi/10 pt-4">
              <label className="block text-[10px] uppercase tracking-[0.25em] font-bold text-sumi/60 mb-2">
                {id ? 'Kamu Bermain sebagai Tamu' : 'You Are Playing as a Guest'}
              </label>

              {/* Tamu yang sudah daftar email tapi BELUM klik tautan di inbox:
                  akun masih anonim (email kosong). Tanpa pemberitahuan ini user
                  mengira pendaftaran gagal — dan login dengan email itu memang
                  belum bisa (Invalid login credentials). */}
              {pendingEmail ? (
                <div className="border-[3px] border-ai/60 bg-ai/5 p-3 mb-3">
                  <p className="text-[11px] font-black text-sumi leading-relaxed">
                    {id
                      ? <>Tinggal satu langkah: buka inbox <span className="break-all">{pendingEmail}</span> dan klik tautan konfirmasi.</>
                      : <>One step left: open your inbox at <span className="break-all">{pendingEmail}</span> and click the confirmation link.</>}
                  </p>
                  <p className="text-[10px] font-semibold text-sumi/60 leading-relaxed mt-1">
                    {id
                      ? 'Selama tautan belum diklik, akun ini masih tercatat sebagai tamu dan belum bisa dipakai login di perangkat lain. Cek juga folder Spam.'
                      : 'Until the link is clicked, this account still counts as a guest and cannot be used to sign in on another device. Check Spam too.'}
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      const r = await resendPendingEmail();
                      setBusy(false);
                      setVerifyNote(r.ok
                        ? { ok: true, msg: id ? `Tautan konfirmasi dikirim ulang ke ${r.email}.` : `Confirmation link re-sent to ${r.email}.` }
                        : { ok: false, msg: id ? 'Gagal mengirim ulang. Coba lagi nanti.' : 'Could not resend. Try again later.' });
                    }}
                    className="mt-2 text-[10px] uppercase tracking-[0.15em] font-bold text-sumi/70 hover:text-shu underline disabled:opacity-40 cursor-pointer"
                  >
                    {id ? 'Kirim ulang tautan konfirmasi' : 'Resend confirmation link'}
                  </button>
                  {verifyNote && (
                    <p className={`text-[10px] font-bold mt-1.5 ${verifyNote.ok ? 'text-ai' : 'text-shu'}`}>{verifyNote.msg}</p>
                  )}
                </div>
              ) : (
                <>
              <p className="text-[11px] text-sumi/60 font-semibold mb-3 leading-relaxed">
                {id
                  ? 'Progresmu tersimpan di perangkat ini saja — TIDAK bisa pindah ke HP/laptop lain. Mau lanjut di perangkat lain? Buat akun dengan email: progresmu ikut pindah ke sana.'
                  : 'Your progress is saved on this device only — it does NOT move to another phone/laptop. Want to continue on another device? Create an email account: your progress comes along.'}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => openAuth('register')}
                  className="py-3 px-5 border-[3px] border-sumi font-black text-xs uppercase tracking-widest bg-ai text-kinari-light shadow-[3px_3px_0_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0_0_#1a1a1a] transition-all disabled:opacity-50 cursor-pointer"
                >
                  {id ? 'Buat Akun dengan Email' : 'Create Account with Email'}
                </button>
                <button
                  type="button"
                  onClick={doSyncNow}
                  disabled={busy || status === 'syncing'}
                  className="py-3 px-5 border-[3px] border-sumi font-bold text-xs uppercase tracking-widest bg-kinari-light text-sumi shadow-[3px_3px_0_0_#1a1a1a] hover:bg-sumi hover:text-kinari-light transition-all disabled:opacity-50 cursor-pointer"
                >
                  {id ? 'Sync Sekarang' : 'Sync Now'}
                </button>
              </div>
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => openAuth('signin')}
                  className="text-[10px] uppercase tracking-[0.15em] font-bold text-sumi/50 hover:text-shu underline cursor-pointer"
                >
                  {id ? 'Sudah punya akun email? Masuk' : 'Already have an email account? Sign in'}
                </button>
              </div>
              <p className="text-[10px] text-sumi/40 font-semibold mt-2 leading-relaxed">
                {id
                  ? 'Satu email = satu akun yang sama di semua perangkat. Masuk dengan email itu di HP/laptop lain → progres ikut.'
                  : 'One email = the same account on every device. Sign in with that email on another phone/laptop → progress follows.'}
              </p>
                </>
              )}
            </div>
          )}

          {/* ── 3. Sudah pakai akun (email) ── */}
          {enabled && isSignedIn && (
            <div className="border-t-[3px] border-sumi/10 pt-4">
              <label className="block text-[10px] uppercase tracking-[0.25em] font-bold text-sumi/60 mb-2">
                {id ? 'Akun' : 'Account'}
              </label>

              {/* Kepemilikan akun — klik untuk GANTI AKUN LAIN (keluar dari
                  akun ini, lalu masuk dengan email lain). Ini jalur yang benar
                  untuk pindah akun; bukan "ganti email" (yang mengubah email
                  akun yang sama). */}
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  await signOut();
                  setBusy(false);
                  openAuth('signin');
                }}
                className="w-full text-left border-[3px] border-sumi/25 bg-kinari-light px-4 py-3 mb-3 hover:border-sumi hover:bg-sumi/5 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <span className="block text-[9px] uppercase tracking-[0.2em] font-bold text-sumi/50 mb-0.5">
                  {id ? 'Kamu sedang menggunakan email ini' : 'You are signed in with this email'}
                </span>
                <span className="block text-sm font-black text-sumi break-all">{user?.email}</span>
                <span className="block text-[10px] uppercase tracking-[0.15em] font-bold text-shu mt-1.5 underline">
                  {id ? 'Klik untuk ganti akun lain →' : 'Click to switch to another account →'}
                </span>
              </button>

              <p className="text-[11px] text-sumi/60 font-semibold mb-2 leading-relaxed">
                {id
                  ? 'Progresmu tersinkron ke email ini — masuk dengan email yang sama di HP/laptop lain, progres ikut.'
                  : 'Your progress is synced to this email — sign in with the same email on another phone/laptop and it follows.'}
              </p>

              {/* BUG 5 — status verifikasi email. Tanpa ini user bingung kenapa
                  sebagian fitur diam padahal "sudah masuk". */}
              {user?.email && (
                <div className="mb-3">
                  {emailUnverified ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[9px] uppercase tracking-[0.15em] font-black px-2 py-1 border-[2px] border-shu text-shu">
                        {id ? 'Email belum diverifikasi' : 'Email not verified'}
                      </span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true); setVerifyNote(null);
                          const r = await resendVerification();
                          setBusy(false);
                          setVerifyNote(r.ok
                            ? { ok: true, msg: id ? 'Tautan verifikasi terkirim — cek inbox.' : 'Verification link sent — check your inbox.' }
                            : { ok: false, msg: id ? 'Gagal mengirim. Coba lagi nanti.' : 'Could not send. Try again later.' });
                        }}
                        className="text-[10px] uppercase tracking-[0.15em] font-bold text-sumi/60 hover:text-shu underline disabled:opacity-40 cursor-pointer"
                      >
                        {id ? 'Kirim ulang' : 'Resend'}
                      </button>
                    </div>
                  ) : (
                    <span className="text-[9px] uppercase tracking-[0.15em] font-black px-2 py-1 border-[2px] border-ai/60 text-ai">
                      {id ? 'Email terverifikasi' : 'Email verified'}
                    </span>
                  )}
                  {verifyNote && (
                    <p className={`text-[10px] font-bold mt-1.5 ${verifyNote.ok ? 'text-ai' : 'text-shu'}`}>{verifyNote.msg}</p>
                  )}
                </div>
              )}

              {/* BUG 4 — ganti email. Kalau salah ketik saat daftar, akun jadi
                  terkunci; ini satu-satunya jalan keluarnya. */}
              <div className="mb-3">
                <button
                  type="button"
                  onClick={() => { setEmailOpen((v) => !v); setEmailNote(null); }}
                  className="text-[10px] uppercase tracking-[0.15em] font-bold text-sumi/50 hover:text-shu underline cursor-pointer"
                >
                  {emailOpen
                    ? (id ? 'Tutup' : 'Close')
                    : (id ? 'Ganti email' : 'Change email')}
                </button>
                {emailOpen && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setBusy(true); setEmailNote(null);
                      const r = await changeEmail(newEmail);
                      setBusy(false);
                      if (r.ok) {
                        setNewEmail('');
                        setEmailNote({ ok: true, msg: id
                          ? `Tautan konfirmasi dikirim ke ${r.email}. Klik tautan itu untuk menyelesaikan ganti email.`
                          : `Confirmation link sent to ${r.email}. Click it to finish changing your email.` });
                      } else {
                        const msg = r.reason === 'same-email'
                          ? (id ? 'Itu email yang sedang dipakai.' : 'That is your current email.')
                          : r.reason === 'invalid-email'
                            ? (id ? 'Format email tidak valid.' : 'Invalid email format.')
                            : r.reason === 'quota'
                              ? (id ? 'Kuota harian habis. Coba besok.' : 'Daily quota reached. Try tomorrow.')
                              : (id ? 'Gagal mengganti email. Coba lagi.' : 'Could not change email. Try again.');
                        setEmailNote({ ok: false, msg });
                      }
                    }}
                    className="mt-2 space-y-2"
                  >
                    <input
                      type="email"
                      required
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder={id ? 'email-baru@contoh.com' : 'new-email@example.com'}
                      className="w-full border-[3px] border-sumi bg-kinari-light px-3 py-2 text-xs font-bold text-sumi placeholder:text-sumi/40 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={busy || !newEmail.trim()}
                      className="py-2 px-4 border-[3px] border-sumi font-black text-[10px] uppercase tracking-widest bg-ai text-kinari-light disabled:opacity-40 cursor-pointer"
                    >
                      {busy ? (id ? 'Mengirim…' : 'Sending…') : (id ? 'Kirim Konfirmasi' : 'Send Confirmation')}
                    </button>
                    {emailNote && (
                      <p className={`text-[10px] font-bold leading-relaxed ${emailNote.ok ? 'text-ai' : 'text-shu'}`}>{emailNote.msg}</p>
                    )}
                  </form>
                )}
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={doSyncNow}
                  disabled={busy || status === 'syncing'}
                  className="py-3 px-5 border-[3px] border-sumi font-bold text-xs uppercase tracking-widest bg-kinari-light text-sumi shadow-[3px_3px_0_0_#1a1a1a] hover:bg-sumi hover:text-kinari-light transition-all disabled:opacity-50 cursor-pointer"
                >
                  {id ? 'Sync Sekarang' : 'Sync Now'}
                </button>
                <button
                  type="button"
                  onClick={async () => { setBusy(true); await signOut(); setBusy(false); }}
                  disabled={busy}
                  className="py-3 px-5 border-[3px] border-sumi/40 font-bold text-xs uppercase tracking-widest bg-kinari-light text-sumi/60 hover:text-shu transition-all disabled:opacity-50 cursor-pointer"
                >
                  {id ? 'Keluar / Ganti Akun' : 'Sign out / Switch account'}
                </button>
              </div>
            </div>
          )}

          {/* Matikan sync (kalau aktif) */}
          {enabled && (
            <div className="border-t-[3px] border-sumi/10 pt-4">
              <button
                type="button"
                onClick={disableSync}
                disabled={busy}
                className="text-[10px] uppercase tracking-[0.15em] font-bold text-sumi/50 hover:text-shu underline disabled:opacity-40 cursor-pointer"
              >
                {id ? 'Matikan sinkronisasi di perangkat ini' : 'Disable sync on this device'}
              </button>
            </div>
          )}

          {/* Info user */}
          {user && (
            <div className="border-t-[3px] border-sumi/10 pt-4">
              <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-sumi/50 break-all">
                {id ? 'ID' : 'ID'}: {user.email || (id ? 'Tamu (perangkat ini)' : 'Guest (this device)')} · {String(user.id).slice(0, 8)}…
              </span>
            </div>
          )}

          {/* Kuota harian — pengaman tier gratis (transparan ke user) */}
          {quota && enabled && (
            <div className="border-t-[3px] border-sumi/10 pt-4">
              <label className="block text-[10px] uppercase tracking-[0.25em] font-bold text-sumi/60 mb-2">
                {id ? 'Kuota Harian Perangkat Ini' : 'Daily Quota (This Device)'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { k: 'write', label: id ? 'Simpan' : 'Save' },
                  { k: 'read', label: id ? 'Baca' : 'Read' },
                  { k: 'auth', label: id ? 'Masuk' : 'Sign-in' },
                ].map(({ k, label }) => {
                  const q = quota[k];
                  const pct = q.limit ? Math.min(100, Math.round((q.used / q.limit) * 100)) : 0;
                  return (
                    <div key={k} className="border-[3px] border-sumi/20 bg-kinari-light px-3 py-2">
                      <span className="text-[9px] uppercase tracking-[0.2em] font-bold text-sumi/50 block">{label}</span>
                      <span className="text-xs font-black text-sumi tabular-nums">{q.used}/{q.limit}</span>
                      <div className="h-1.5 bg-sumi/10 mt-1.5 overflow-hidden">
                        <div className={`h-full ${pct > 80 ? 'bg-shu' : 'bg-ai'}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="text-[10px] font-bold text-sumi/40 mt-2 leading-relaxed">
                {id
                  ? 'Batas harian otomatis per-perangkat — melindungi kuota gratis Supabase. Reset tiap tengah malam UTC.'
                  : 'Automatic per-device daily caps — protect the free Supabase quota. Resets daily at UTC midnight.'}
              </p>

              {/* BUG 3 — sisa kuota EMAIL (bukan kuota sync). Ditampilkan
                  sebelum user menekan kirim, bukan sesudah kena 429. */}
              <p className="text-[10px] font-bold text-sumi/40 mt-1.5 leading-relaxed">
                {id
                  ? `Email terkirim 1 jam terakhir: ${mailQuota.sent}/${mailQuota.limit}${mailQuota.remaining === 0 ? ' — kuota habis, tunggu ±1 jam.' : ''}`
                  : `Emails sent in the last hour: ${mailQuota.sent}/${mailQuota.limit}${mailQuota.remaining === 0 ? ' — quota used up, wait about an hour.' : ''}`}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Popup Masuk / Daftar (opsional) */}
      <AuthModal open={modalOpen} onClose={() => setModalOpen(false)} initialTab={authTab} />
    </div>
  );
}

export default SyncSettings;
