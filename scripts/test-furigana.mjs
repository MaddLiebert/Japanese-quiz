import { readFileSync } from 'node:fs';
import { annotate, coverage } from '../src/features/kurikulum/furiganaText.js';

const dict = JSON.parse(readFileSync('src/data/readingDict.json', 'utf8'));
const cur = JSON.parse(readFileSync('src/data/curriculum.json', 'utf8'));

const samples = [
  'わたしは マイク・ミラーです。',
  'サントスさんは 学生じゃ ありません。',
  'きのうは 寒かったです。',
  '北海道は 九州より 大きいです。',
  'これは ミラーさんが 作った ケーキです。',
  '雨が 降ったら、出かけません。',
  '図書館で 本を 借りる とき、カードが 要ります。',
  'お仕事は 何ですか。',
];
console.log('=== CONTOH HASIL ===');
for (const s of samples) {
  const segs = annotate(s, dict);
  console.log(segs.map((x) => (x.r ? `${x.t}(${x.r})` : x.t)).join(''));
}

let tot = 0;
let cov = 0;
const missing = new Map();
for (const ch of cur.chapters) {
  const texts = [
    ...ch.bunpou.map((b) => b.text),
    ...ch.reibun.map((r) => r.text),
    ...ch.conversation.lines.map((l) => l.text),
  ];
  for (const t of texts) {
    const c = coverage(t, dict);
    tot += c.kanjiTotal;
    cov += c.kanjiCovered;
    if (c.kanjiCovered < c.kanjiTotal) {
      for (const s of annotate(t, dict)) {
        if (!s.r && /[\u4e00-\u9faf々]/.test(s.t)) missing.set(s.t, (missing.get(s.t) || 0) + 1);
      }
    }
  }
}
console.log('\n=== CAKUPAN ===');
console.log('kanji total:', tot, '| dapat bacaan:', cov, `(${((cov / tot) * 100).toFixed(1)}%)`);
console.log('potongan tanpa bacaan (unik):', missing.size);
console.log(
  [...missing.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([k, v]) => `${k}(${v})`)
    .join(' ')
);
