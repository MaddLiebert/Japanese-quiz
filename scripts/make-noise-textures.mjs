// Buat tekstur noise PNG statis (pengganti feTurbulence runtime).
//
// KENAPA:
// feTurbulence adalah SVG *filter* — hasilnya dihitung saat raster. Kalau
// elemennya berada di dalam lapisan yang di-scale/translate terus-menerus
// (Ken Burns di SceneLayer), browser me-raster ulang permukaan seluas layar
// tiap frame. Fractal noise 4 octaves itu mahal → animasi patah-patah.
//
// Bitmap PNG yang di-tile praktis gratis: browser cuma menyalin piksel.
// Hasil visualnya sama (grain halus monokrom), biayanya jauh lebih kecil.
//
// Dibuat tanpa dependensi: PNG ditulis manual (signature + IHDR + IDAT + IEND).
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

// CRC32 untuk chunk PNG
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const body = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

/**
 * Buat PNG RGBA berisi noise monokrom.
 *
 * @param {number} size    lebar = tinggi (piksel)
 * @param {number} seed    benih acak (biar reproducible)
 * @param {number} maxAlpha alpha maksimum (0-255)
 * @param {number} density 0..1 — seberapa banyak piksel yang terlihat
 */
function noisePng(size, seed, maxAlpha, density = 1) {
  // PRNG deterministik (mulberry32)
  let s = seed >>> 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // baris PNG: tiap baris diawali byte filter (0 = none)
  const raw = Buffer.alloc(size * (size * 4 + 1));
  let p = 0;
  for (let y = 0; y < size; y++) {
    raw[p++] = 0; // filter none
    for (let x = 0; x < size; x++) {
      // noise halus: campur dua sampel supaya tidak terlalu "TV static"
      const a = rnd();
      const b = rnd();
      const v = (a + b) / 2;
      const alpha = v < 1 - density ? 0 : Math.round(v * maxAlpha);
      raw[p++] = 0; // R (hitam, warna diatur oleh opacity elemen)
      raw[p++] = 0; // G
      raw[p++] = 0; // B
      raw[p++] = alpha;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // color type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Tiga varian: halus (kertas), sedang, dan kasar (beton/film grain)
const VARIAN = [
  { nama: 'noise-fine', size: 128, seed: 1337, maxAlpha: 26, density: 0.55 },
  { nama: 'noise-mid', size: 160, seed: 4242, maxAlpha: 40, density: 0.6 },
  { nama: 'noise-coarse', size: 192, seed: 9001, maxAlpha: 54, density: 0.5 },
];

const hasil = {};
for (const v of VARIAN) {
  const png = noisePng(v.size, v.seed, v.maxAlpha, v.density);
  const b64 = png.toString('base64');
  hasil[v.nama] = { bytes: png.length, b64 };
  writeFileSync(`public/textures/${v.nama}.png`, png);
  console.log(`${v.nama.padEnd(14)} ${v.size}x${v.size}  ${(png.length / 1024).toFixed(1)} KB`);
}

writeFileSync('.hermes/noise-textures.json', JSON.stringify(hasil, null, 1));
console.log('\ndata URL disimpan di .hermes/noise-textures.json');
console.log('total base64:', Math.round(Object.values(hasil).reduce((s, v) => s + v.b64.length, 0) / 1024), 'KB');
