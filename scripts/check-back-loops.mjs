// Cari tombol "kembali" yang masih memakai PUSH (penyebab loop riwayat).
//
// Pola loop: halaman A --klik--> halaman B --tombol kembali PUSH--> halaman A
// --klik--> halaman B ... Tombol back browser lalu memantul A-B-A-B.
//
// Deteksi: elemen <button> yang teksnya mengandung "kembali"/"back"/"←"
// dan onClick-nya navigate('/path') TANPA { replace: true }.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) out.push(...walk(p));
    else if (/\.jsx?$/.test(name) && !/\.test\./.test(name)) out.push(p);
  }
  return out;
}

const files = [...walk('src/pages'), ...walk('src/features')];
const temuan = [];

for (const f of files) {
  const src = readFileSync(f, 'utf8');
  const lines = src.split('\n');

  lines.forEach((l, i) => {
    if (!/onClick=\{/.test(l)) return;
    const nav = l.match(/navigate\(\s*["'`]([^"'`]+)["'`]\s*(,\s*\{[^}]*\})?\s*\)/);
    if (!nav) return;
    const [, path, opts] = nav;
    const replace = opts && /replace\s*:\s*true/.test(opts);
    if (replace) return;                       // replace aman
    if (path === '/') return;                  // ke beranda, bukan "kembali"

    // lihat 3 baris sebelumnya + 4 sesudahnya untuk mencari teks "kembali"
    const konteks = lines.slice(Math.max(0, i - 3), i + 5).join(' ');
    const adaTeksKembali = /kembali|\bback\b|←|previous/i.test(konteks);
    if (adaTeksKembali) {
      temuan.push({ file: f.split('\\').join('/'), baris: i + 1, path, teks: l.trim().slice(0, 90) });
    }
  });
}

console.log(`tombol "kembali" yang masih PUSH: ${temuan.length}\n`);
temuan.forEach((t) => {
  console.log(`  ${t.file}:${t.baris}`);
  console.log(`    → navigate("${t.path}")  (tanpa replace)`);
  console.log(`    ${t.teks}`);
});
if (!temuan.length) console.log('  (tidak ada — semua tombol kembali sudah mundur dengan benar)');
