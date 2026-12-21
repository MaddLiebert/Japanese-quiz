// ─────────────────────────────────────────────────────────────────────────────
// redirect.js — alamat balik (redirectTo) untuk tautan email: reset sandi,
// magic link, dan OAuth.
//
// Masalah yang dicegah: dulu `redirectTo` selalu `location.origin`. Kalau app
// sedang dibuka dari `http://localhost:5173` (dev), tautan di email mengarah ke
// localhost — TIDAK bisa diklik dari HP, dan user menyimpulkan fiturnya rusak.
//
// Aturan: alamat PRODUKSI yang eksplisit menang (`VITE_SITE_URL`), baru origin
// sekarang sebagai cadangan. Origin lokal TIDAK ditebak menjadi domain produksi
// (menebak = tautan nyasar ke alamat yang belum tentu terdaftar di dashboard
// Supabase), tapi ditandai `local` supaya UI bisa memperingatkan.
//
// MURNI: tanpa akses browser → bisa dites `node --test`.
// ─────────────────────────────────────────────────────────────────────────────

// Host yang hanya hidup di mesin sendiri.
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '[::1]', '::1']);

export const isLocalUrl = (url) => {
  try {
    const { hostname } = new URL(String(url));
    if (LOCAL_HOSTS.has(hostname)) return true;
    // 192.168.x / 10.x / 172.16–31.x / *.local (mDNS)
    return /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(hostname) || hostname.endsWith('.local');
  } catch {
    return false;
  }
};

const trimSlash = (s) => String(s || '').trim().replace(/\/+$/, '');

// → { url, source: 'env'|'origin'|'none', local }
export const resolveAuthRedirect = ({ siteUrl, origin } = {}) => {
  const site = trimSlash(siteUrl);
  if (site) return { url: site, source: 'env', local: isLocalUrl(site) };
  const o = trimSlash(origin);
  if (o) return { url: o, source: 'origin', local: isLocalUrl(o) };
  return { url: undefined, source: 'none', local: false };
};
