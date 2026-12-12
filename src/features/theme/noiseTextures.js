// Tekstur grain statis — pengganti feTurbulence runtime.
//
// KENAPA DIGANTI:
// Semua tema (kecuali cyberpunk) memakai `feTurbulence` di dalam
// `backgroundImage`. Itu SVG FILTER: hasilnya dihitung saat raster. Karena
// lapisan backdrop ikut di-scale oleh Ken Burns (SceneLayer), browser harus
// me-raster ulang permukaan seluas layar tiap frame — fractal noise 2–4
// octaves itu mahal, dan di situlah animasi jadi patah-patah.
//
// Yang mulus (cyberpunk) justru SATU-SATUNYA yang tidak memakai turbulence.
//
// Solusinya: bitmap PNG yang di-tile. Browser cuma menyalin piksel — praktis
// gratis, dan hasil visualnya sama (grain monokrom halus).
//
// File PNG dibuat oleh scripts/make-noise-textures.mjs. Di-import sebagai URL
// (bukan base64 inline) supaya bisa di-cache browser dan tidak menggelembungkan
// bundle JS.

import fine from "../../../public/textures/noise-fine.png";
import mid from "../../../public/textures/noise-mid.png";
import coarse from "../../../public/textures/noise-coarse.png";

/** Grain halus — kertas, washi, permukaan lembut. */
export const NOISE_FINE = `url("${fine}")`;

/** Grain sedang — beton, batu, halaman buku. */
export const NOISE_MID = `url("${mid}")`;

/** Grain kasar — film grain, beton tua, tekstur cetakan. */
export const NOISE_COARSE = `url("${coarse}")`;

/** Ukuran tile harus cocok dengan ukuran file supaya mulus tanpa sambungan. */
export const NOISE_SIZE = {
  fine: "128px 128px",
  mid: "160px 160px",
  coarse: "192px 192px",
};

/**
 * Gabungkan beberapa lapis grain menjadi satu `backgroundImage`.
 * @param {...string} layers  NOISE_FINE, NOISE_MID, dst.
 */
export function noiseLayers(...layers) {
  return layers.filter(Boolean).join(", ");
}
