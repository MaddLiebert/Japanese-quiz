// ─────────────────────────────────────────────────────────────────────────────
// InkReveal — teks yang "muncul seperti ditulis kuas": tersingkap dari KIRI ke
// KANAN lewat mask gradien tinta (bukan fade biasa), plus sedikit ink bleed.
//
// Cara kerja: teks di-render normal, lalu ditutup lapisan mask `clip-path` yang
// membuka dari kiri. Ditambah sapuan kuas (path) yang bergerak bersama.
// `reduced` → teks langsung tampil penuh (info tetap terbaca tanpa animasi).
//
// Props: delay (dtk), duration (dtk), reduced, className, style, as.
// ─────────────────────────────────────────────────────────────────────────────
import { motion } from 'motion/react';

export function InkReveal({
  children,
  delay = 0,
  duration = 1.6,
  reduced = false,
  className = '',
  style = {},
  as = 'div',
  align = 'center',
}) {
  const MotionTag = motion[as] || motion.div;

  if (reduced) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }

  const from = align === 'right' ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0%)';

  return (
    <div className="relative">
      {/* Teks nyata — tersingkap lewat clip-path (efek ditulis).
          `filter: blur` dihapus: blur yang dianimasikan memaksa paint ulang
          teks tiap frame. Efek "tinta meresap" tetap dapat dari clip-path +
          opacity, yang jauh lebih murah. */}
      <MotionTag
        className={className}
        style={{ ...style, willChange: 'clip-path, opacity' }}
        initial={{ clipPath: from, opacity: 0.15 }}
        animate={{ clipPath: 'inset(0 0 0 0%)', opacity: 1 }}
        transition={{ delay, duration, ease: [0.33, 1, 0.68, 1] }}
      >
        {children}
      </MotionTag>

      {/* Ujung kuas — garis tinta tipis yang menyapu, lalu memudar.
          PENTING: pakai `x` (transform), BUKAN `left`. Animasi `left` memicu
          reflow tiap frame; transform hanya di compositor. Dulu di sini
          `left: 0% → 100%` — kalau komponen ini dipakai, itu jadi sumber
          patah-patah. Sekarang aman kalau nanti dipakai. */}
      <motion.span
        className="pointer-events-none absolute top-0 bottom-0 w-[3px]"
        style={{ background: 'linear-gradient(180deg, transparent, var(--emk-ink), transparent)', opacity: 0.55, willChange: 'transform' }}
        initial={{ x: '0%', opacity: 0 }}
        animate={{ x: '100%', opacity: [0, 0.55, 0] }}
        transition={{ delay, duration, ease: [0.33, 1, 0.68, 1] }}
        aria-hidden="true"
      />
    </div>
  );
}

export default InkReveal;
