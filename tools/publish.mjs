// 예약 공개: queue/ (git에 올라가지 않는 보관함)에 있는 '10년 전 날짜' 중 오늘 KST 기준 공개일이 된 것만 사이트 쪽으로 옮긴다.
// 사용: node tools/publish.mjs [--today=2016-12-15]   (--today는 '오늘의 10년 전' 날짜를 직접 지정, 테스트용)
// 공개일: 한국시간 오늘의 10년 전(예: 2026-12-15 0시 -> 2016-12-15). 그 날짜 이하만 공개된다.
// queue/ 구조: content.json({dates, articles}), market.json(전체 지수 시계열 + top), img/, og/{날짜}/{slug}.jpg
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const Q = path.join(ROOT, 'queue');
const arg = process.argv.find(a => a.startsWith('--today='));
const kst = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
const TODAY_OLD = arg ? arg.slice(8) : (Number(kst.slice(0, 4)) - 10) + kst.slice(4);
const readJson = async f => JSON.parse(await fs.readFile(f, 'utf8'));
const exists = async f => !!(await fs.stat(f).catch(() => null));

const pubContentF = path.join(ROOT, 'src/content.json');
const pub = await readJson(pubContentF);
let published = [];

if (await exists(path.join(Q, 'content.json'))) {
  const q = await readJson(path.join(Q, 'content.json'));
  const due = Object.keys(q.dates).filter(d => d <= TODAY_OLD).sort();
  for (const d of due) {
    pub.dates[d] = q.dates[d]; delete q.dates[d];
    const arts = q.articles.filter(a => a.date === d);
    q.articles = q.articles.filter(a => a.date !== d);
    pub.articles = pub.articles.filter(a => a.date !== d).concat(arts);
    for (const a of arts) for (const im of a.images) {
      const from = path.join(Q, 'img', im.file), to = path.join(ROOT, 'img', im.file);
      if (await exists(from)) { await fs.rename(from, to).catch(async () => { await fs.copyFile(from, to); await fs.rm(from); }); }
    }
    const qo = path.join(Q, 'og', d);
    if (await exists(qo)) { await fs.mkdir(path.join(ROOT, 'og'), { recursive: true }); await fs.rm(path.join(ROOT, 'og', d), { recursive: true, force: true }); await fs.rename(qo, path.join(ROOT, 'og', d)); }
    const qh = path.join(Q, 'og', 'home', d + '.jpg');
    if (await exists(qh)) { await fs.mkdir(path.join(ROOT, 'og', 'home'), { recursive: true }); await fs.rename(qh, path.join(ROOT, 'og', 'home', d + '.jpg')); }
    published.push(d);
  }
  // 날짜 오름차순 정렬 유지(보기 좋게)
  pub.articles.sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? -1 : 1));
  await fs.writeFile(pubContentF, JSON.stringify(pub, null, 1));
  await fs.writeFile(path.join(Q, 'content.json'), JSON.stringify(q, null, 1));
}

// 시장 데이터: 공개 market.json 에는 공개일 이하의 지수와 top 만 둔다
const pubMarketF = path.join(ROOT, 'src/market.json');
const qMarketF = path.join(Q, 'market.json');
const pm = await readJson(pubMarketF);
const full = (await exists(qMarketF)) ? await readJson(qMarketF) : pm;
const out = { index: {}, top: {} };
for (const k of Object.keys(full.index)) out.index[k] = full.index[k].filter(p => p[0] <= TODAY_OLD);
for (const d of Object.keys(full.top)) if (d <= TODAY_OLD) out.top[d] = full.top[d];
for (const d of Object.keys(pm.top)) if (d <= TODAY_OLD && !out.top[d]) out.top[d] = pm.top[d];
await fs.writeFile(pubMarketF, JSON.stringify(out));

console.log(JSON.stringify({ todayOld: TODAY_OLD, published, publicDates: Object.keys(pub.dates).sort(), queued: (await exists(path.join(Q, 'content.json'))) ? Object.keys((await readJson(path.join(Q, 'content.json'))).dates).sort() : [] }));
