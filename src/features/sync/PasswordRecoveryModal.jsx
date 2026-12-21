import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useSync } from './SyncContext';
import { MIN_PASSWORD } from './recovery';

// ── Ikon mata (lihat / sembunyikan sandi) — sama seperti AuthModal ───────────
function EyeIcon({ open }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden="true">
      {open ? (
        <>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </>
      ) : (
        <>
          <path d="M9.9 4.24A9.1 9.1 0 0 1 12 4c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.4 4.3M6.6 6.6A17.5 17.5 0 0 0 2 11s3.5 7 10 7a9.2 9.2 0 0 0 4.1-.9" />
          <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
          <path d="m2 2 20 20" />
        </>
      )}
    </svg>
  );
}

function PasswordField({ value, onChange, placeholder, autoComplete, id, label }) {
  const [show, setShow] = useState(false);
  return (
    <label className="block">
      <span className="block text-[10px] uppercase tracking-[0.2em] font-bold text-sumi/60 mb-1.5">{label}</span>
      <div className="relative">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="w-full border-[3px] border-sumi bg-kinari-light pl-4 pr-12 py-3 text-sm font-bold text-sumi placeholder:text-sumi/40 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Sembunyikan sandi' : 'Lihat sandi'}
          title={show ? 'Sembunyikan sandi' : 'Lihat sandi'}
          className="absolute right-0 top-0 h-full w-12 flex items-center justify-center text-sumi/50 hover:text-sumi transition-colors cursor-pointer"
          tabIndex={-1}
        >
          <EyeIcon open={show} />
        </button>
      </div>
    </label>
  );
}

// ── 新パスワード — form sandi baru setelah klik tautan reset ────────────────
// Muncul OTOMATIS saat `recovery` true (event PASSWORD_RECOVERY). Selama form
// ini terbuka app tidak bisa dipakai normal: tanpa ini, user yang lupa sandi
// "masuk" tapi sandi lama tetap berlaku — akunnya tidak bisa dipulihkan.
//
// Sengaja TIDAK bisa ditutup lewat klik overlay atau Esc (hanya tombolnya
// sendiri), supaya user tidak melewati satu-satunya jalan keluar dari akun
// yang terkunci. Tetap ada opsi "nanti saja" — sesi tidak dibuang, dan user
// bisa mengulang lewat "Lupa sandi?" di menu Masuk kapan saja.
export function PasswordRecoveryModal() {
  const { language } = useLanguage();
  const id = language === 'id';
  const { recovery, updatePassword, cancelRecovery, user } = useSync();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const [done, setDone] = useState(false);
  // Salinan status "selesai" milik form. `recovery` di context sudah jadi false
  // begitu sandi tersimpan — kalau modal bergantung pada itu saja, layar
  // konfirmasi tak pernah sempat terlihat dan modal menghilang mendadak.
  const [justSaved, setJustSaved] = useState(false);
  const open = recovery || justSaved;

  // Kunci scroll latar selama form terbuka.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  // Reset isi tiap kali alur dimulai.
  useEffect(() => {
    if (recovery) {
      setPassword(''); setConfirm(''); setNote(null); setDone(false); setBusy(false);
      setJustSaved(false);
    }
  }, [recovery]);

  if (!open) return null;

  const tooShort = password.length > 0 && password.length < MIN_PASSWORD;
  const mismatch = confirm.length > 0 && password !== confirm;
  const canSubmit = password.length >= MIN_PASSWORD && password === confirm && !busy;

  const submit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setNote(null);
    const r = await updatePassword(password, confirm);
    if (r.ok) {
      setJustSaved(true);
      setDone(true);
      setNote({ ok: true, msg: id ? 'Sandi baru tersimpan. Kamu bisa masuk dengan sandi itu sekarang.' : 'New password saved. You can sign in with it now.' });
    } else {
      const map = {
        short: id ? `Sandi minimal ${MIN_PASSWORD} karakter.` : `Password must be at least ${MIN_PASSWORD} characters.`,
        mismatch: id ? 'Dua sandi tidak sama.' : 'The two passwords do not match.',
        empty: id ? 'Sandi tidak boleh kosong.' : 'Password cannot be empty.',
      };
      const raw = String(r.message || '');
      const msg = map[r.reason] || (/Password should be at least/i.test(raw)
        ? (id ? `Sandi minimal ${MIN_PASSWORD} karakter.` : `Password must be at least ${MIN_PASSWORD} characters.`)
        : (raw || (id ? 'Gagal menyimpan sandi. Coba lagi.' : 'Could not save the password. Try again.')));
      setNote({ ok: false, msg });
    }
    setBusy(false);
  };

  return createPortal(
    <div className="fixed inset-0 z-[400] flex items-center justify-center p-4 bg-sumi/70 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pw-recovery-title"
        className="w-full max-w-md border-[3px] border-sumi bg-kinari shadow-[6px_6px_0_0_#1a1a1a] max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between gap-3 border-b-[3px] border-sumi/15 px-5 py-4">
          <div className="flex items-center gap-3">
            <h3 id="pw-recovery-title" className="text-lg font-serif font-black text-sumi">
              {id ? 'Buat Sandi Baru' : 'Set a New Password'}
            </h3>
            <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-sumi/40">新パスワード</span>
          </div>
        </div>

        <div className="p-5">
          {done ? (
            <>
              <p className="text-sm font-bold text-ai leading-relaxed">{note?.msg}</p>
              <p className="text-[11px] text-sumi/60 font-semibold mt-2 leading-relaxed">
                {id
                  ? 'Lain kali masuk pakai email + sandi baru ini. Tautan di email sudah tidak berlaku (sekali pakai).'
                  : 'Next time sign in with your email + this new password. The link in the email is already used up (single use).'}
              </p>
              <button
                type="button"
                onClick={() => { setJustSaved(false); cancelRecovery(); }}
                className="mt-4 w-full py-3 px-5 border-[3px] border-sumi font-black text-xs uppercase tracking-widest bg-ai text-kinari-light shadow-[3px_3px_0_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0_0_#1a1a1a] transition-all cursor-pointer"
              >
                {id ? 'Lanjut Main' : 'Continue'}
              </button>
            </>
          ) : (
            <>
              <p className="text-[11px] text-sumi/60 font-semibold mb-4 leading-relaxed">
                {id
                  ? <>Kamu membuka tautan reset sandi{user?.email ? <> untuk <span className="font-black text-sumi">{user.email}</span></> : null}. Masukkan sandi baru untuk menyelesaikan pemulihan akun.</>
                  : <>You opened a password reset link{user?.email ? <> for <span className="font-black text-sumi">{user.email}</span></> : null}. Enter a new password to finish recovering your account.</>}
              </p>

              <form onSubmit={submit} className="space-y-3">
                <PasswordField
                  id="pw-recovery-new"
                  label={id ? 'Sandi baru' : 'New password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={id ? `Minimal ${MIN_PASSWORD} karakter` : `At least ${MIN_PASSWORD} characters`}
                  autoComplete="new-password"
                />
                <PasswordField
                  id="pw-recovery-confirm"
                  label={id ? 'Ulangi sandi baru' : 'Repeat new password'}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder={id ? 'Ketik ulang sandi baru' : 'Type the new password again'}
                  autoComplete="new-password"
                />

                <p className="text-[10px] font-bold leading-relaxed">
                  {tooShort ? (
                    <span className="text-shu">{id ? `Kurang dari ${MIN_PASSWORD} karakter.` : `Shorter than ${MIN_PASSWORD} characters.`}</span>
                  ) : mismatch ? (
                    <span className="text-shu">{id ? 'Dua sandi belum sama.' : 'The passwords do not match yet.'}</span>
                  ) : (
                    <span className="text-sumi/40">{id ? `Minimal ${MIN_PASSWORD} karakter.` : `At least ${MIN_PASSWORD} characters.`}</span>
                  )}
                </p>

                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="w-full py-3 px-5 border-[3px] border-sumi font-black text-xs uppercase tracking-widest bg-ai text-kinari-light shadow-[3px_3px_0_0_#1a1a1a] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0_0_#1a1a1a] transition-all disabled:opacity-40 cursor-pointer"
                >
                  {busy ? (id ? 'Menyimpan…' : 'Saving…') : (id ? 'Simpan Sandi Baru' : 'Save New Password')}
                </button>
              </form>

              {note && !note.ok && (
                <p className="text-[11px] font-bold mt-4 leading-relaxed text-shu">{note.msg}</p>
              )}

              <div className="mt-4 border-t-[3px] border-sumi/10 pt-3">
                <button
                  type="button"
                  onClick={cancelRecovery}
                  className="text-[10px] uppercase tracking-[0.15em] font-bold text-sumi/50 hover:text-shu underline cursor-pointer"
                >
                  {id ? 'Nanti saja' : 'Not now'}
                </button>
                <p className="text-[10px] text-sumi/40 font-semibold mt-1.5 leading-relaxed">
                  {id
                    ? 'Kalau dilewati, sandi lama tetap berlaku. Kamu bisa mengulang lewat "Lupa sandi?" di menu Masuk kapan saja.'
                    : 'If you skip, the old password stays. You can repeat this via "Forgot password?" on the sign-in screen any time.'}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ── リンク切れ — pemberitahuan kalau tautan auth kadaluarsa / sudah dipakai ──
// Tanpa ini user mendarat di beranda tanpa penjelasan dan menyimpulkan tombol
// "Lupa sandi" rusak. Tidak memblokir app: hanya kartu kecil yang bisa ditutup.
export function LinkErrorBanner() {
  const { language } = useLanguage();
  const id = language === 'id';
  const { linkError, clearLinkError } = useSync();
  if (!linkError) return null;
  return (
    <div
      role="alert"
      className="fixed left-1/2 -translate-x-1/2 top-3 z-[350] w-[min(92vw,32rem)] border-[3px] border-shu bg-kinari shadow-[4px_4px_0_0_#1a1a1a] p-3 flex items-start gap-3"
    >
      <p className="flex-1 text-[11px] font-bold text-sumi leading-relaxed">
        <span className="text-shu font-black">{id ? 'Tautan tidak berlaku. ' : 'Link not valid. '}</span>
        {linkError}
      </p>
      <button
        type="button"
        onClick={clearLinkError}
        aria-label={id ? 'Tutup' : 'Dismiss'}
        className="w-6 h-6 shrink-0 flex items-center justify-center border-[2px] border-sumi/30 text-sumi/60 hover:text-shu hover:border-shu text-sm leading-none cursor-pointer"
      >
        ×
      </button>
    </div>
  );
}

export default PasswordRecoveryModal;
