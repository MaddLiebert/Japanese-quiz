import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Modul murni tak import JSON; test memuat sendiri (pola repo).
//
// CATATAN: dulu file ini juga menguji `mondai-chapters.json` (kurikulum kedua
// yang sudah dihapus). Sekarang soal hanya ada di `mondai.json`, dan kaitan
// soal↔bab ada di `curriculum.json` lewat field `mondaiIds`.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const MONDAI = JSON.parse(readFileSync(join(ROOT, 'src/data/mondai.json'), 'utf8'));
const CHAPTERS = JSON.parse(readFileSync(join(ROOT, 'src/data/curriculum.json'), 'utf8')).chapters;

const byId = new Map(MONDAI.map((m) => [m.id, m]));
// soal yang benar-benar terpakai di bab (lewat mondaiIds)
const allQuestions = CHAPTERS.flatMap((c) => (c.mondaiIds || []).map((id) => byId.get(id)).filter(Boolean));

test('mondai.json: setiap soal punya questionText_en + explanation_en', () => {
  const missing = MONDAI.filter((m) => !m.questionText_en?.trim() || !m.explanation_en?.trim()).map((m) => m.id);
  assert.deepEqual(missing, [], `soal tanpa EN: ${missing.join(', ')}`);
});

test('setiap soal yang tersambung ke bab punya versi Inggris', () => {
  const missing = allQuestions.filter((m) => !m.questionText_en?.trim() || !m.explanation_en?.trim()).map((m) => m.id);
  assert.deepEqual(missing, [], `soal chapter tanpa EN: ${missing.join(', ')}`);
});

test('mondai: jumlah soal konsisten (87 total, 87 tersambung ke bab)', () => {
  assert.equal(MONDAI.length, 87);
  assert.equal(allQuestions.length, 87);
});

test('setiap mondaiId menunjuk soal yang benar-benar ada', () => {
  const hilang = [];
  for (const c of CHAPTERS) {
    for (const id of c.mondaiIds || []) {
      if (!byId.has(id)) hilang.push(`bab ${c.chapter}: ${id}`);
    }
  }
  assert.deepEqual(hilang, []);
});

test('mondai: versi EN benar-benar beda dari ID untuk soal berbahasa Indonesia', () => {
  // Soal yang questionText-nya MURNI Jepang (mis. "患者[かんじゃ]は…") memang tak
  // punya versi EN — ID=EN wajar. Yang WAJIB beda = soal berbahasa Indonesia
  // (mengandung huruf Latin + kata Indonesia).
  const isIndonesian = (s) => /[A-Za-z]/.test(s) && /(Pertanyaan|Percakapan|Audio|berapa|apa|siapa|Bagaimana|Di mana|Kapan)/i.test(s);
  const same = MONDAI
    .filter((m) => isIndonesian(m.questionText) && m.questionText === m.questionText_en)
    .map((m) => m.id);
  assert.deepEqual(same, [], `questionText_en masih sama dgn ID: ${same.join(', ')}`);
});
