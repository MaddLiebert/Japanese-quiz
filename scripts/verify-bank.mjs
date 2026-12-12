// Verifikasi akhir T7: integritas bank soal.
import { buildExam, scoreExam } from '../src/features/n5exam/n5exam.js';
import { readFileSync } from 'node:fs';

const bank = JSON.parse(readFileSync('src/data/n5-exam.json', 'utf8'));
const DS = {
  grammar: JSON.parse(readFileSync('src/data/grammar.json', 'utf8')),
  mondai: JSON.parse(readFileSync('src/data/mondai.json', 'utf8')),
  kanji: JSON.parse(readFileSync('src/data/kanji.json', 'utf8')),
  kotoba: JSON.parse(readFileSync('src/data/kotoba.json', 'utf8')),
};

let bad = 0;
const fail = (m) => { console.log('  ✖', m); bad += 1; };

// 1. Tidak ada id kembar di seluruh bank
const allIds = [];
for (const [t, arr] of Object.entries(bank)) {
  if (!Array.isArray(arr)) continue;
  for (const it of arr) allIds.push(it.id);
}
const dupIds = allIds.filter((x, i) => allIds.indexOf(x) !== i);
console.log(`1. id kembar di bank: ${new Set(dupIds).size}`);
if (dupIds.length) fail(`id kembar: ${[...new Set(dupIds)].join(', ')}`);

// 2. Setiap soal: 4 opsi unik, correctIndex valid, answer == options[correctIndex]
let checked = 0;
for (const [t, arr] of Object.entries(bank)) {
  if (!Array.isArray(arr)) continue;
  for (const it of arr) {
    checked += 1;
    if (it.options.length !== 4) fail(`${it.id} (${t}): opsi ${it.options.length}`);
    if (new Set(it.options).size !== 4) fail(`${it.id} (${t}): opsi kembar`);
    if (!(it.correctIndex >= 0 && it.correctIndex < 4)) fail(`${it.id} (${t}): correctIndex ${it.correctIndex}`);
    if (it.options[it.correctIndex] !== it.answer) fail(`${it.id} (${t}): answer tidak sinkron`);
    if (!it.explanation) fail(`${it.id} (${t}): tanpa penjelasan`);
  }
}
console.log(`2. soal diperiksa: ${checked} (semua wajib 4 opsi unik + answer sinkron)`);

// 3. Satu ujian tidak boleh memuat soal kembar
let dupInExam = 0;
for (let i = 0; i < 200; i += 1) {
  const ids = buildExam(bank, DS).flatMap((s) => s.items.map((q) => q.id));
  if (new Set(ids).size !== ids.length) dupInExam += 1;
}
console.log(`3. ujian dengan soal kembar (dari 200): ${dupInExam}`);
if (dupInExam) fail('ada ujian memuat soal kembar');

// 4. Skoring: semua benar = max, semua salah = 0
// CATATAN: scoreExam menerima ARRAY boolean per posisi (answers[cursor++]),
// bukan map id→index. Ini yang bikin verifier versi pertama salah.
const exam = buildExam(bank, DS);
const n = exam.reduce((a, s) => a + s.items.length, 0);
const allTrue = scoreExam(exam, Array.from({ length: n }, () => true));
const allFalse = scoreExam(exam, Array.from({ length: n }, () => false));
console.log(`4. skor semua benar: ${allTrue.total} | semua salah: ${allFalse.total}`);
if (allFalse.total !== 0) fail(`skor semua salah = ${allFalse.total}, harusnya 0`);
if (allTrue.total !== allTrue.lkrScaled + allTrue.listeningScaled) fail('total != lkr + listening');
if (allTrue.total > 180) fail(`skor maksimum ${allTrue.total} melebihi 180`);

// 5. Setiap soal yang butuh audio punya file audio yang benar-benar ada
import { existsSync } from 'node:fs';
let missingAudio = 0;
for (const arr of Object.values(bank)) {
  if (!Array.isArray(arr)) continue;
  for (const it of arr) {
    if (!it.audio) continue;
    const p = it.audio.replace(/^\//, 'public/');
    if (!existsSync(p)) { missingAudio += 1; if (missingAudio <= 5) console.log('  ⚠ audio hilang:', it.id, it.audio); }
  }
}
console.log(`5. audio hilang: ${missingAudio}`);
if (missingAudio) fail(`${missingAudio} soal tanpa file audio`);

// 6. reading_mid konsisten pakai notasi furigana
const rm = bank.reading_mid;
const rmBad = rm.filter((x) => /[\u4e00-\u9fff]/.test(x.passage) && !/[\u4e00-\u9fff]+\[[ぁ-ん]+\]/.test(x.passage));
console.log(`6. reading_mid tanpa notasi furigana: ${rmBad.length} / ${rm.length}`);
if (rmBad.length) fail(`reading_mid tanpa furigana: ${rmBad.map((x) => x.id).join(', ')}`);

console.log(bad === 0 ? '\n✅ SEMUA VERIFIKASI LULUS' : `\n❌ ${bad} MASALAH`);
process.exit(bad === 0 ? 0 : 1);
