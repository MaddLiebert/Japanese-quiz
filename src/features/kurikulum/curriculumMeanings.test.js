import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Guard arti kasual 例文 & 会話.
//
// Kenapa dijaga: arti ini ditulis manual satu per satu (407 baris). Kalau ada
// yang salah posisi (array tidak sejajar), arti akan menempel ke kalimat yang
// salah — dan pemain belajar terjemahan yang keliru tanpa ada yang menangkap.
//
// Yang dikunci:
//   1. jumlah arti = jumlah baris (reibun & kaiwa)
//   2. tiap entri punya m_id (Indonesia) dan m_en (Inggris)
//   3. arti tidak kosong

const ROOT = process.cwd();
const cur = JSON.parse(readFileSync(join(ROOT, 'src/data/curriculum.json'), 'utf8'));
const meanings = JSON.parse(readFileSync(join(ROOT, 'src/data/curriculumMeanings.json'), 'utf8'));

const chaptersWithMeanings = Object.keys(meanings).filter((k) => k !== '_readme');

test('arti reibun sejajar jumlahnya dengan kalimat', () => {
  const bad = [];
  for (const ch of cur.chapters) {
    const m = meanings[String(ch.chapter)];
    if (!m) continue;                       // bab yang belum diisi — dicek di test lain
    const arr = m.reibun || [];
    if (arr.length !== ch.reibun.length) {
      bad.push(`bab ${ch.chapter}: reibun ${ch.reibun.length} kalimat, ${arr.length} arti`);
    }
  }
  assert.deepEqual(bad, []);
});

test('arti kaiwa sejajar jumlahnya dengan baris dialog', () => {
  const bad = [];
  for (const ch of cur.chapters) {
    const m = meanings[String(ch.chapter)];
    if (!m) continue;
    const arr = m.kaiwa || [];
    if (arr.length !== ch.conversation.lines.length) {
      bad.push(`bab ${ch.chapter}: kaiwa ${ch.conversation.lines.length} baris, ${arr.length} arti`);
    }
  }
  assert.deepEqual(bad, []);
});

test('SEMUA bab punya arti lengkap (tidak boleh ada yang kosong)', () => {
  const missing = [];
  for (const ch of cur.chapters) {
    const m = meanings[String(ch.chapter)];
    if (!m) { missing.push(`bab ${ch.chapter}: belum ada arti`); continue; }
    if ((m.reibun || []).length !== ch.reibun.length) {
      missing.push(`bab ${ch.chapter}: reibun ${(m.reibun || []).length}/${ch.reibun.length}`);
    }
    if ((m.kaiwa || []).length !== ch.conversation.lines.length) {
      missing.push(`bab ${ch.chapter}: kaiwa ${(m.kaiwa || []).length}/${ch.conversation.lines.length}`);
    }
  }
  assert.deepEqual(missing, [], 'semua 25 bab harus punya arti lengkap');
});

test('total arti = total baris kurikulum', () => {
  const totalReibun = cur.chapters.reduce((s, c) => s + c.reibun.length, 0);
  const totalKaiwa = cur.chapters.reduce((s, c) => s + c.conversation.lines.length, 0);
  const gotReibun = chaptersWithMeanings.reduce((s, k) => s + (meanings[k].reibun || []).length, 0);
  const gotKaiwa = chaptersWithMeanings.reduce((s, k) => s + (meanings[k].kaiwa || []).length, 0);
  assert.equal(gotReibun, totalReibun);
  assert.equal(gotKaiwa, totalKaiwa);
  assert.equal(totalReibun, 173);
  assert.equal(totalKaiwa, 234);
});

test('tiap arti punya versi Indonesia dan Inggris', () => {
  const bad = [];
  for (const key of chaptersWithMeanings) {
    const m = meanings[key];
    for (const [kind, arr] of [['reibun', m.reibun], ['kaiwa', m.kaiwa]]) {
      (arr || []).forEach((e, i) => {
        if (!e.m_id?.trim()) bad.push(`bab ${key} ${kind}[${i}]: m_id kosong`);
        if (!e.m_en?.trim()) bad.push(`bab ${key} ${kind}[${i}]: m_en kosong`);
      });
    }
  }
  assert.deepEqual(bad.slice(0, 10), []);
});

test('arti tidak sama persis dengan teks Jepangnya (bukan placeholder)', () => {
  // penjaga sederhana: arti harus beda bahasa, jadi tidak boleh mengandung
  // mayoritas karakter Jepang
  const JP = /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf]/g;
  const bad = [];
  for (const key of chaptersWithMeanings) {
    const m = meanings[key];
    for (const [kind, arr] of [['reibun', m.reibun], ['kaiwa', m.kaiwa]]) {
      (arr || []).forEach((e, i) => {
        const jp = (e.m_id || '').match(JP) || [];
        if (jp.length > 0) bad.push(`bab ${key} ${kind}[${i}]: arti masih mengandung Jepang`);
      });
    }
  }
  assert.deepEqual(bad.slice(0, 10), []);
});
