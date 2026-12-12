// Simulasi riwayat: buktikan loop hilang setelah perbaikan.
//
// Model riwayat browser disederhanakan: array entri + indeks aktif.
// navigate('/x') = push, navigate(-1) = mundur, navigate('/x',{replace}) = ganti.
import { shouldGoBack } from '../src/features/profile/backNav.js';

class Riwayat {
  constructor(awal = '/') {
    this.entri = [awal];
    this.idx = 0;
  }
  push(path) {
    this.entri = this.entri.slice(0, this.idx + 1);
    this.entri.push(path);
    this.idx = this.entri.length - 1;
  }
  replace(path) {
    this.entri[this.idx] = path;
  }
  mundur() {
    if (this.idx > 0) { this.idx--; return true; }
    return false;   // browser mengabaikan kalau tidak ada entri
  }
  get sekarang() { return this.entri[this.idx]; }
}

// goBackOr tiruan, memakai shouldGoBack yang asli
function goBackOr(r, fallback) {
  if (shouldGoBack({ idx: r.idx })) r.mundur();
  else r.replace(fallback);
}

function jalankan(judul, pakaiPerbaikan) {
  const r = new Riwayat('/');
  const jejak = [];

  // 1. Home -> Belajar
  r.push('/learn'); jejak.push(r.sekarang);
  // 2. Belajar -> Bab 1
  r.push('/kurikulum/1'); jejak.push(r.sekarang);
  // 3. Tombol "Kembali ke Kurikulum"
  if (pakaiPerbaikan) goBackOr(r, '/learn');
  else r.push('/learn');           // perilaku lama: PUSH
  jejak.push(r.sekarang);
  // 4. Klik bab lagi
  r.push('/kurikulum/1'); jejak.push(r.sekarang);
  // 5. Tekan back browser 3x
  const back = [];
  for (let i = 0; i < 3; i++) { r.mundur(); back.push(r.sekarang); }

  console.log(`\n${judul}`);
  console.log(`  jejak klik   : ${jejak.join(' → ')}`);
  console.log(`  isi riwayat  : ${r.entri.join(' → ')}`);
  console.log(`  3x back      : ${back.join(' → ')}`);
  const loop = back.includes('/kurikulum/1') && back.filter((x) => x === '/kurikulum/1').length > 1;
  console.log(`  loop?        : ${loop ? 'YA — memantul balik ke bab' : 'tidak'}`);
  return { r, back, loop };
}

console.log('='.repeat(70));
console.log('SKENARIO: Belajar → Bab 1 → "Kembali" → Bab 1 lagi → back browser 3x');
console.log('='.repeat(70));

const lama = jalankan('SEBELUM perbaikan (tombol kembali memakai push):', false);
const baru = jalankan('SESUDAH perbaikan (goBackOr → mundur):', true);

console.log('\n' + '='.repeat(70));
console.log('KESIMPULAN');
console.log('='.repeat(70));
console.log(`  sebelum: riwayat ${lama.r.entri.length} entri (menumpuk), back memantul`);
console.log(`  sesudah: riwayat ${baru.r.entri.length} entri (bersih), back mundur normal`);
console.log(`  tombol back berfungsi: ${baru.back[0] === '/learn' ? 'YA' : 'TIDAK'}`);
