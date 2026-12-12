// Parse hasil bacaan buku (docs/mnn-bab-*.md) menjadi JSON terstruktur.
//
// Kenapa parser, bukan tulis manual: 80 文型 + 173 例文 + 234 baris 会話 sudah
// ada teksnya di docs. Menyalin manual = 487 baris kerja yang bisa salah ketik,
// dan kesalahannya tidak akan ketahuan. Parser + validasi jauh lebih aman.
import { readFileSync, writeFileSync } from 'node:fs';

const FILES = [
  'docs/mnn-bab-01.md',
  'docs/mnn-bab-02-03.md',
  'docs/mnn-bab-04-06.md',
  'docs/mnn-bab-07-08.md',
  'docs/mnn-bab-09-11.md',
  'docs/mnn-bab-12-13.md',
  'docs/mnn-bab-14-17.md',
  'docs/mnn-bab-18-19.md',
  'docs/mnn-bab-20-25.md',
];

const chapters = new Map();

function ensure(n) {
  if (!chapters.has(n)) {
    chapters.set(n, {
      chapter: n,
      title: null,
      kaiwaTitle: null,
      cd: null,
      bunpou: [],
      reibun: [],
      kaiwa: [],
    });
  }
  return chapters.get(n);
}

for (const file of FILES) {
  const text = readFileSync(file, 'utf8');
  // pecah per bagian "## 第N課 ... — 文型 / 例文 / 会話「...」"
  const blocks = text.split(/^## /m).slice(1);

  for (const block of blocks) {
    const head = block.split('\n')[0].trim();
    const chMatch = head.match(/^第(\d+)課/);
    if (!chMatch) continue;
    const n = Number(chMatch[1]);
    const ch = ensure(n);

    if (/—\s*文型/.test(head)) {
      // baris bernomor
      for (const line of block.split('\n')) {
        const m = line.match(/^(\d+)\.\s*(.+)$/);
        if (m) ch.bunpou.push({ no: Number(m[1]), text: m[2].trim() });
      }
    } else if (/—\s*例文/.test(head)) {
      for (const line of block.split('\n')) {
        const m = line.match(/^(\d+)\.\s*(.+)$/);
        if (m) ch.reibun.push({ no: Number(m[1]), text: m[2].trim() });
      }
    } else if (/会話/.test(head)) {
      // judul: 会話「...」CDxx
      const titleMatch = head.match(/会話[「『](.+?)[」』]/);
      if (titleMatch) ch.kaiwaTitle = titleMatch[1];
      const cdMatch = head.match(/CD(\d+)/);
      if (cdMatch) ch.cd = Number(cdMatch[1]);
      // tabel dialog
      for (const line of block.split('\n')) {
        if (!line.startsWith('|')) continue;
        const cells = line.split('|').map((c) => c.trim());
        if (cells.length < 4) continue;
        const speaker = cells[1];
        const utterance = cells[2];
        if (/^-+$/.test(speaker) || speaker === 'Penutur') continue;
        if (!speaker || !utterance) continue;
        ch.kaiwa.push({ speaker, text: utterance });
      }
    }
  }
}

// ---- validasi ----
const errors = [];
for (let n = 1; n <= 25; n++) {
  if (!chapters.has(n)) { errors.push(`bab ${n} tidak ada`); continue; }
  const c = chapters.get(n);
  if (!c.bunpou.length) errors.push(`bab ${n}: 文型 kosong`);
  if (!c.reibun.length) errors.push(`bab ${n}: 例文 kosong`);
  if (!c.kaiwa.length) errors.push(`bab ${n}: 会話 kosong`);
  if (!c.kaiwaTitle) errors.push(`bab ${n}: judul 会話 kosong`);
}

const out = { chapters: [...chapters.values()].sort((a, b) => a.chapter - b.chapter) };
writeFileSync('.hermes/mnn-parsed.json', JSON.stringify(out, null, 1));

console.log('bab terparsing:', out.chapters.length);
console.log('文型 total:', out.chapters.reduce((a, c) => a + c.bunpou.length, 0));
console.log('例文 total:', out.chapters.reduce((a, c) => a + c.reibun.length, 0));
console.log('会話 baris total:', out.chapters.reduce((a, c) => a + c.kaiwa.length, 0));
if (errors.length) {
  console.error('\nMASALAH:');
  errors.forEach((e) => console.error('  ✗ ' + e));
  process.exit(1);
}
console.log('\nsemua 25 bab valid');
