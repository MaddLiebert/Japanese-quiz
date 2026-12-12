// Render halaman buku MNN yang dibutuhkan untuk materi kurikulum.
//
// Kenapa script ini ada: kedua PDF adalah hasil SCAN (tanpa text layer, tesseract
// tidak terpasang). Satu-satunya cara membaca isinya akurat = render ke gambar lalu
// baca lewat vision. Script ini menyiapkan gambar + manifest supaya pembacaan bisa
// dilakukan bertahap tanpa mengulang render.
//
// Offset terverifikasi: pdf page = halaman buku + 22 (buku utama).
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';

const OUT = '.hermes/mnn-pages';
mkdirSync(OUT, { recursive: true });

// halaman awal tiap bab menurut 目次 (halaman buku)
const CH_START = {
  1: 6, 2: 14, 3: 22, 4: 32, 5: 40, 6: 48, 7: 56, 8: 66, 9: 74, 10: 82,
  11: 90, 12: 98, 13: 110, 14: 118, 15: 126, 16: 134, 17: 144, 18: 152,
  19: 160, 20: 170, 21: 178, 22: 186, 23: 196, 24: 204, 25: 212,
};

const OFFSET = 22;
const MAIN = 'kurikulum mnn/Minna No Nihongo I (main text book).pdf';

const py = `
import pymupdf, sys, json
jobs = json.loads(sys.argv[1])
d = pymupdf.open(sys.argv[2])
done = []
for j in jobs:
    pix = d[j["page"]].get_pixmap(dpi=130)
    pix.save(j["out"])
    done.append(j["out"])
d.close()
print(json.dumps(done))
`;

const jobs = [];
for (const [ch, start] of Object.entries(CH_START)) {
  // 文型 + 例文 = halaman pertama bab
  jobs.push({ page: start + OFFSET, out: `${OUT}/ch${String(ch).padStart(2, '0')}-a-bunkei.png`, ch: +ch, part: 'bunkei' });
  // 会話 = halaman berikutnya
  jobs.push({ page: start + 1 + OFFSET, out: `${OUT}/ch${String(ch).padStart(2, '0')}-b-kaiwa.png`, ch: +ch, part: 'kaiwa' });
}

const pending = jobs.filter((j) => !existsSync(j.out));
console.log('total halaman dibutuhkan:', jobs.length, '| sudah ada:', jobs.length - pending.length);

if (pending.length) {
  // proses per 10 supaya tidak kehabisan memori
  for (let i = 0; i < pending.length; i += 10) {
    const chunk = pending.slice(i, i + 10);
    const res = execFileSync('python', ['-c', py, JSON.stringify(chunk), MAIN], { encoding: 'utf8', maxBuffer: 1 << 26 });
    process.stdout.write(`render ${Math.min(i + 10, pending.length)}/${pending.length}\r`);
  }
  console.log('\nrender selesai');
}

writeFileSync(`${OUT}/manifest.json`, JSON.stringify(jobs, null, 1));
console.log('manifest:', `${OUT}/manifest.json`);
