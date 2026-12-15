// node build.mjs  -> 루트에 정적 HTML 생성 (GitHub Pages가 그대로 서빙)
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const cfg = JSON.parse(await fs.readFile(path.join(ROOT, 'src/site.config.json'), 'utf8'));
const content = JSON.parse(await fs.readFile(path.join(ROOT, 'src/content.json'), 'utf8'));
const CATS = [['국내', 'domestic'], ['세계', 'world'], ['정치', 'politics'], ['사회', 'society'], ['경제', 'economy'], ['금융', 'finance'], ['산업', 'industry'], ['주식', 'stock'], ['부동산', 'realestate'], ['IT/과학', 'tech'], ['문화', 'culture']];
const SITE = (cfg.domain ? 'https://' + cfg.domain : cfg.url).replace(/\/$/, '');
import crypto from 'node:crypto';
const ASSETV = ['style.css', 'app.js'].map(f => crypto.createHash('md5').update(fsSync.readFileSync(new URL('./src/' + f, import.meta.url))).digest('hex').slice(0, 6)).join('');
const BASEPATH = new URL(SITE).pathname.replace(/\/$/, ''); // '/years-ago' 또는 ''
const ADS = cfg.adsense && cfg.adsense.client ? cfg.adsense : null; // { client:'ca-pub-...', slotHome:'', slotArticle:'' }
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dateKo = d => { const [y, m, dd] = d.split('-').map(Number); return `${y}년 ${m}월 ${dd}일 ${WD[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()]}요일`; };
const ago = d => `${cfg.baseYear - Number(d.slice(0, 4))}년 전`;
// 카드 이미지 위에 얹는 '10년 전 + 날짜' 배지
const dateBadge = d => `<span class="dt"><b>${ago(d)}</b>${d.replace(/-/g, '.')}</span>`;
// 예약 공개 안전장치: 한국시간 오늘의 10년 전 날짜보다 미래인 날짜는 절대 사이트에 내보내지 않는다(테스트: TODAY_OLD=YYYY-MM-DD 환경변수)
const kstNow = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
const TODAY_OLD = process.env.TODAY_OLD || ((Number(kstNow.slice(0, 4)) - 10) + kstNow.slice(4));
content.articles = content.articles.filter(a => a.date <= TODAY_OLD);
// 표시 옵션(site.config.json): showSources(기본 true) 기사 하단 출처 줄, showPosters(기본 false) 영화·음악 포스터/앨범 커버
const SHOW_SRC = cfg.showSources !== false, SHOW_POSTER = cfg.showPosters === true;
if (!SHOW_POSTER) for (const a of content.articles) { const keep = a.images.filter(i => !i.poster); if (keep.length) a.images = keep; }
for (const k of Object.keys(content.dates)) if (k > TODAY_OLD) delete content.dates[k];
const articles = content.articles.map(a => ({ ...a, image: a.images[0].file, caption: a.images[0].caption, poster: !!a.images[0].poster }));
const dates = Object.keys(content.dates).sort().reverse();
const byDate = d => CATS.map(c => articles.find(a => a.date === d && a.cat === c[0])).filter(Boolean);
// 공유 버튼: 링크는 JS 없이도 동작, 복사·기기 공유는 app.js가 처리
const shareBar = (a, pos) => {
  const u = `${SITE}/${a.date}/${a.slug}/`, eu = encodeURIComponent(u), et = encodeURIComponent(`${a.title} - ${cfg.name}`);
  return `<div class="share" data-url="${esc(u)}" data-title="${esc(a.title)}" data-text="${esc(a.sub)}"><span class="sl">${pos === 'top' ? '공유' : '이 기사 공유하기'}</span>` +
    `<button type="button" class="sb-native" hidden>공유</button>` +
    `<button type="button" class="sb-copy">링크 복사</button>` +
    `<a href="https://share.naver.com/web/shareView?url=${eu}&title=${et}" target="_blank" rel="noopener">네이버</a>` +
    `<a href="https://twitter.com/intent/tweet?url=${eu}&text=${et}" target="_blank" rel="noopener">X</a>` +
    `<a href="https://www.facebook.com/sharer/sharer.php?u=${eu}" target="_blank" rel="noopener">페이스북</a>` +
    `<span class="sm" role="status" aria-live="polite"></span></div>`;
};
const PAGES = ['about', 'editorial', 'privacy', 'terms', 'contact'];
const market = JSON.parse(await fs.readFile(path.join(ROOT, 'src/market.json'), 'utf8'));
const fmt = n => Number(n).toLocaleString('en-US');

// 지수 차트(인라인 SVG): 기준일까지 최근 거래일 종가 추이
function chartSvg(name, tradeDate) {
  const pts = market.index[name].filter(p => p[0] <= tradeDate).slice(-60);
  const W = 440, H = 200, L = 46, R = 54, T = 16, B = 26;
  const vals = pts.map(p => p[1]); let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = (hi - lo) * 0.12 || 1; lo -= pad; hi += pad;
  const x = i => L + (W - L - R) * (i / (pts.length - 1)), y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[1]).toFixed(1)}`).join('');
  const area = `${line}L${x(pts.length - 1).toFixed(1)},${H - B}L${L},${H - B}Z`;
  let grid = '';
  for (let k = 0; k < 3; k++) { const v = lo + (hi - lo) * (k + 0.5) / 3; grid += `<line x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="gl"/><text x="${L - 5}" y="${(y(v) + 3.5).toFixed(1)}" class="ax" text-anchor="end">${fmt(Math.round(v))}</text>`; }
  let xs = '', lastMonth = '';
  pts.forEach((p, i) => { const m = p[0].slice(0, 7); if (m !== lastMonth) { lastMonth = m; if (i > 2 || i === 0) xs += `<text x="${x(i).toFixed(1)}" y="${H - 8}" class="ax" text-anchor="${i === 0 ? 'start' : 'middle'}">${Number(m.slice(5))}월</text>`; } });
  const lx = x(pts.length - 1), ly = y(vals[vals.length - 1]), prev = vals[vals.length - 2], d = vals[vals.length - 1] - prev;
  const hiI = vals.indexOf(Math.max(...vals)), loI = vals.indexOf(Math.min(...vals));
  const mark = (i, t, up) => `<circle cx="${x(i).toFixed(1)}" cy="${y(vals[i]).toFixed(1)}" r="2.6" class="mk"/><text x="${x(i).toFixed(1)}" y="${(y(vals[i]) + (up ? -6 : 13)).toFixed(1)}" class="ax" text-anchor="middle">${t} ${fmt(vals[i])}</text>`;
  const desc = `${name} 최근 ${pts.length}개 거래일 종가 추이(${pts[0][0]} ~ ${pts[pts.length - 1][0]}). 마지막 ${fmt(vals[vals.length - 1])}, 기간 최고 ${fmt(Math.max(...vals))}, 최저 ${fmt(Math.min(...vals))}`;
  return `<figure class="ch"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(desc)}"><title>${esc(desc)}</title>${grid}<path d="${area}" class="ar"/><path d="${line}" class="ln"/>${xs}${mark(hiI, '최고', true)}${mark(loI, '최저', false)}<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="3.6" class="lc"/><text x="${(lx + 7).toFixed(1)}" y="${(ly + 4).toFixed(1)}" class="lv ${d >= 0 ? 'up' : 'dn'}">${fmt(vals[vals.length - 1])}</text></svg><figcaption>${name} 일별 종가, 최근 ${pts.length}거래일(${pts[0][0].slice(5).replace('-', '.')} ~ ${pts[pts.length - 1][0].slice(5).replace('-', '.')}). 출처: Yahoo Finance</figcaption></figure>`;
}
function topTable(name, rows) {
  return `<div class="tp"><h4>${name} 시가총액 상위 10종목</h4><table><thead><tr><th>순위</th><th>종목</th><th>종가(원)</th><th>전일비</th><th>등락률</th></tr></thead><tbody>${rows.map((r, i) => { const c = r.chg > 0 ? 'up' : r.chg < 0 ? 'dn' : 'eq'; const mk = r.chg > 0 ? '▲' : r.chg < 0 ? '▼' : '-'; return `<tr><td>${i + 1}</td><td class="nmx">${esc(r.name)}</td><td>${fmt(r.close)}</td><td class="${c}">${mk}${r.chg ? fmt(Math.abs(r.chg)) : ''}</td><td class="${c}">${r.rate > 0 ? '+' : ''}${r.rate.toFixed(2)}%</td></tr>`; }).join('')}</tbody></table></div>`;
}
function marketBlock(date) {
  const t = market.top[date]; if (!t) return '';
  const td = t.tradeDate, tdKo = td.slice(5).replace('-', '.');
  return `<section class="mkt"><h3 class="mh">지수 차트와 시가총액 상위 종목 <span>${tdKo} 종가 기준${td !== date ? ' (휴장일에 따라 직전 거래일)' : ''}</span></h3><div class="chs">${chartSvg('KOSPI', td)}${chartSvg('KOSDAQ', td)}</div><div class="tps">${topTable('코스피', t.KOSPI)}${topTable('코스닥', t.KOSDAQ)}</div><p class="mn">시가총액 순위는 해당일 종가에 상장주식수를 고려해 산출한 추정치이며, 우선주는 별도 종목으로 집계했습니다. 종가·등락은 증권사 시세 자료 기준이며, 투자 권유가 아닙니다.</p></section>`;
}

// 빌드 결과 정리(날짜 폴더는 전부 지우고 공개된 날짜만 다시 만든다)
for (const e of await fs.readdir(ROOT)) if (/^\d{4}-\d{2}-\d{2}$/.test(e)) await fs.rm(path.join(ROOT, e), { recursive: true, force: true });
for (const d of [...dates, ...CATS.map(c => c[1]), 'archive', ...PAGES, 'data', 'assets']) await fs.rm(path.join(ROOT, d), { recursive: true, force: true });
await fs.mkdir(path.join(ROOT, 'data'), { recursive: true });
await fs.mkdir(path.join(ROOT, 'assets'), { recursive: true });
await fs.copyFile(path.join(ROOT, 'src/style.css'), path.join(ROOT, 'assets/style.css'));
await fs.copyFile(path.join(ROOT, 'src/app.js'), path.join(ROOT, 'assets/app.js'));
await fs.cp(path.join(ROOT, 'src/fonts'), path.join(ROOT, 'assets/fonts'), { recursive: true });
for (const f of await fs.readdir(path.join(ROOT, 'src/icons'))) await fs.copyFile(path.join(ROOT, 'src/icons', f), path.join(ROOT, f));
await fs.writeFile(path.join(ROOT, 'site.webmanifest'), JSON.stringify({ name: cfg.name, short_name: cfg.name, start_url: BASEPATH + '/', display: 'standalone', background_color: '#f6f1e5', theme_color: '#f6f1e5', icons: [{ src: BASEPATH + '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: BASEPATH + '/icon-512.png', sizes: '512x512', type: 'image/png' }] }));
await fs.writeFile(path.join(ROOT, 'data/articles.json'), JSON.stringify({
  dates: content.dates, cats: CATS, ads: ADS ? { client: ADS.client, slotHome: ADS.slotHome || '' } : null,
  articles: articles.map(({ date, cat, slug, title, image, caption, poster }) => ({ date, cat, slug, title, image, caption, poster: poster ? 1 : 0 }))
}));

const write = async (rel, html) => { const f = path.join(ROOT, rel); await fs.mkdir(path.dirname(f), { recursive: true }); await fs.writeFile(f, html); };
const adUnit = (slot, fmt = 'auto') => ADS && slot
  ? `<div class="adslot"><div class="adlb">광고</div><ins class="adsbygoogle" style="display:block" data-ad-client="${esc(ADS.client)}" data-ad-slot="${esc(slot)}" data-ad-format="${fmt}" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>` : '';

function layout({ depth, title, desc, canon, body, ogImage, type = 'website', ld, abs = false, noindex = false }) {
  const up = abs ? BASEPATH + '/' : '../'.repeat(depth);
  const chips = CATS.map(c => `<a href="${up}${c[1]}/">${c[0]}</a>`).join('') + `<a href="${up}archive/">전체</a>`;
  const full = canon ? SITE + canon : SITE + '/';
  const og = SITE + '/' + (ogImage || ('og/home/' + (dates[0] || '') + '.jpg'));
  const adHead = ADS ? `\n<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(ADS.client)}" crossorigin="anonymous"></script>` : '';
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">${noindex ? '\n<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="${full}">
<meta property="og:type" content="${type}"><meta property="og:site_name" content="${esc(cfg.name)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${full}"><meta property="og:image" content="${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${BASEPATH}/favicon.ico" sizes="48x48"><link rel="icon" type="image/png" sizes="32x32" href="${BASEPATH}/favicon-32.png"><link rel="apple-touch-icon" href="${BASEPATH}/apple-touch-icon.png"><link rel="manifest" href="${BASEPATH}/site.webmanifest"><meta name="theme-color" content="#f6f1e5">
<link rel="alternate" type="application/rss+xml" title="${esc(cfg.name)}" href="${up}feed.xml">
<link rel="preload" as="font" type="font/woff2" crossorigin href="${up}assets/fonts/ghserif-900.woff2"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;700;900&display=swap"><link rel="stylesheet" href="${up}assets/style.css?v=${ASSETV}">${adHead}${ld ? `\n<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''}
</head><body><div class="wrap">
<header class="mast"><div class="mt"><div class="ear"><b>10년 전</b><i>오늘의 뉴스</i></div><a class="logo" href="${up}">${esc(cfg.name)}</a><div class="ear"><b>매일 0시</b><i>발행</i></div></div></header>
<nav class="chips">${chips}</nav>
${body}
<footer>
<div>${esc(cfg.name)} · 10년 전 오늘의 뉴스를 다시 읽습니다. 당시 보도와 공개 자료를 바탕으로 정리한 기록이며, 수치와 표현은 해당 시점 기준입니다.</div>
<div>사진은 퍼블릭 도메인·CC0 또는 CC BY·CC BY-SA 등 자유 이용 허락 자료이며${SHOW_POSTER ? '(영화·음악 기사의 포스터·앨범 커버 제외)' : ''}, 작가와 라이선스는 각 사진 아래에 표기합니다. 행사 당일 촬영이 아닌 사진은 ‘자료사진’으로 표기합니다. 주식·부동산·금융 기사는 투자 권유가 아닙니다.</div>
<nav class="fnav"><a href="${up}about/">소개</a><a href="${up}editorial/">편집·출처 원칙</a><a href="${up}privacy/">개인정보처리방침</a><a href="${up}terms/">이용안내·저작권</a><a href="${up}contact/">문의·정정 요청</a><a href="${up}feed.xml">RSS</a></nav>
<div>© ${cfg.published.slice(0, 4)} ${esc(cfg.name)}</div>
</footer></div>
<script src="${up}assets/app.js?v=${ASSETV}"></script></body></html>`;
}

// 홈: 자바스크립트 없이도 최신 기사 쌍이 보이도록 사전 렌더링(app.js가 오늘 날짜 기준으로 다시 그린다)
function homeStatic() {
  const d = dates[0];
  if (!d) return '<p class="banner">아직 준비된 기사가 없습니다.</p>';
  const art = (d, c) => articles.find(a => a.date === d && a.cat === c);
  const url = a => `${a.date}/${a.slug}/`;
  const hd = art(d, content.dates[d].hero), l = ago(d), m = content.dates[d];
  let h = `<div class="pos one"><a class="side" href="${url(hd)}" style="background-image:url('img/${esc(hd.image)}')"></a>` +
    `<div class="plb" style="left:14px">${l} · ${d.slice(0, 4)}</div>` +
    `<div class="big">${d.slice(5).replace('-', '.')}</div><div class="dd">${dateKo(d).replace(/^\d+년 /, '')}</div>` +
    `<div class="hl" style="left:16px"><span class="tg">${hd.cat}</span><br>${esc(hd.title)}</div></div>` +
    `<div class="hlm"><div>${esc(hd.title)}</div></div>` +
    `<div class="pcr">${esc(hd.caption)}</div>`;
  h += '<div class="sec">그날의 숫자</div><div class="tri one"><div>' +
    `<div class="yr">${l} · ${d.replace(/-/g, '.')}</div><div class="stg">${m.stats.map(s => `<div><div class="lb">${esc(s[0])}</div><div class="nm">${esc(s[1])}</div></div>`).join('')}</div><div class="hh ser">${esc(m.headline)}</div></div></div>` + adUnit(ADS && ADS.slotHome);
  h += '<div class="sec">카테고리별 기사</div>';
  h += `<section class="rl one b"><div class="sc">` +
    CATS.map(c => art(d, c[0])).filter(Boolean).map(a => `<a class="cd" href="${url(a)}"><span class="ph${a.poster ? ' pt' : ''}"><img src="img/${esc(a.image)}" alt="${esc(a.cat)} 기사 사진" loading="lazy">${dateBadge(a.date)}</span><div class="t"><span class="tg">${a.cat}</span> ${esc(a.title)}</div></a>`).join('') + '</div></section>';
  return h;
}
await write('index.html', layout({
  depth: 0, title: `${cfg.name} - ${cfg.tagline}`,
  desc: '10년 전 오늘 어떤 일이 있었을까. 그날의 국내·세계·정치·사회·경제·금융·산업·주식·부동산·IT/과학·문화 기사를 모아 봅니다.',
  canon: '/', body: `<main id="home">${homeStatic()}</main>`,
  ld: { '@context': 'https://schema.org', '@type': 'WebSite', name: cfg.name, url: SITE + '/', inLanguage: 'ko' }
}));

// 기사
const jsonLdFor = a => ({
  '@context': 'https://schema.org', '@type': 'NewsArticle', headline: a.title, datePublished: a.date, inLanguage: 'ko',
  image: [SITE + '/img/' + a.image], publisher: { '@type': 'Organization', name: cfg.name }, mainEntityOfPage: `${SITE}/${a.date}/${a.slug}/`
});
for (const a of articles) {
  const other = null;
  const list = byDate(a.date), i = list.indexOf(a), prev = list[i - 1], next = list[i + 1];
  const paras = a.paras.map(p => `<p class="b">${esc(p)}</p>`);
  const mid = Math.min(2, paras.length - 1);
  const parasHtml = paras.map((p, idx) => (idx === mid ? adUnit(ADS && ADS.slotArticle) : '') + p).join('');
  const body = `<article class="art">
<div class="kick"><span class="tg">${a.cat}</span> ${ago(a.date)} · ${dateKo(a.date)}</div>
<h1>${esc(a.title)}</h1>
<p class="sub">${esc(a.sub)}</p>
<div class="by">${esc(cfg.name)} · 기준일 ${a.date.replace(/-/g, '.')} · <a href="../../editorial/">작성·출처 원칙</a></div>
${shareBar(a, 'top')}
<div class="nums">${a.nums.map(n => `<div><b>${esc(n[0])}</b><span>${esc(n[1])}</span></div>`).join('')}</div>
${a.images.map(im => `<figure${im.poster ? ' class="pf"' : ''}><img src="../../img/${im.file}" alt="${esc(a.cat)} 기사 사진" loading="lazy"><figcaption>${esc(im.caption)}</figcaption></figure>`).join('')}
${parasHtml}
${a.cat === '주식' ? marketBlock(a.date) : ''}
${SHOW_SRC && a.sources ? `<div class="src">출처: ${esc(a.sources)}</div>` : ''}
${shareBar(a, 'bottom')}
${adUnit(ADS && ADS.slotArticle)}
${other ? `<a class="other" href="../../${other.date}/${other.slug}/"><span class="yr">같은 분야, ${ago(other.date)} (${other.date.slice(0, 4)})</span><b>${esc(other.title)}</b></a>` : ''}
<div class="pn">${prev ? `<a href="../${prev.slug}/">‹ ${prev.cat}</a>` : '<span></span>'}${next ? `<a href="../${next.slug}/">${next.cat} ›</a>` : '<span></span>'}</div>
</article>`;
  await write(`${a.date}/${a.slug}/index.html`, layout({
    depth: 2, title: `${a.title} - ${cfg.name}`, desc: a.sub, canon: `/${a.date}/${a.slug}/`, body, ogImage: `og/${a.date}/${a.slug}.jpg`, type: 'article', ld: jsonLdFor(a)
  }));
}

// 카테고리
for (const [name, slug] of CATS) {
  const list = articles.filter(a => a.cat === name).sort((x, y) => (x.date < y.date ? 1 : -1));
  const body = `<div class="kick">카테고리</div><h2 class="ct">${name}</h2><div class="two">${list.map(a => `<a class="cd2" href="../${a.date}/${a.slug}/"><div class="yr">${ago(a.date)} · ${a.date.slice(0, 4)}</div><span class="ph${a.poster ? ' pt' : ''}"><img src="../img/${a.image}" alt="" loading="lazy">${dateBadge(a.date)}</span><h3>${esc(a.title)}</h3><div class="sb">${esc(a.sub)}</div></a>`).join('')}</div>`;
  await write(`${slug}/index.html`, layout({ depth: 1, title: `${name} - ${cfg.name}`, desc: `${name} 분야의 10년 전 오늘 기사 모음`, canon: `/${slug}/`, body }));
}

// 아카이브
{
  const body = `<div class="kick">전체</div><h2 class="ct">지난 기사</h2>` + dates.map(d => `<section class="al"><h3>${dateKo(d)} · ${ago(d)}</h3>${byDate(d).map(a => `<a href="../${a.date}/${a.slug}/"><span class="tg">${a.cat}</span>${esc(a.title)}</a>`).join('')}</section>`).join('');
  await write('archive/index.html', layout({ depth: 1, title: `지난 기사 - ${cfg.name}`, desc: '지금까지 정리한 날짜별 기사 목록', canon: '/archive/', body }));
}

// 정보 페이지
const ISSUES = `https://github.com/${cfg.repo}/issues`;
const contactLine = cfg.contactEmail ? `이메일 <a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a>` : `<a href="${ISSUES}">GitHub 이슈</a>`;
const prose = (kick, h, inner) => `<div class="prose"><div class="kick">${kick}</div><h2 class="ct">${h}</h2>${inner}</div>`;
const info = {
  about: ['소개', `${esc(cfg.name)}는`, `${esc(cfg.name)}는 오늘과 같은 날짜, 10년 전에 어떤 일이 있었는지 다시 읽는 뉴스 기록입니다.`, `<p>매일 한국시간 0시에 그날의 10년 전 기사가 홈에 올라옵니다. 같은 날 여러 분야의 기사를 모아 읽으면 그때의 숫자와 분위기를 한눈에 볼 수 있습니다.</p>
<h2>무엇을 다루나요</h2><p>국내·세계·정치·사회·경제·금융·산업·주식·부동산·IT/과학·문화 열한 분야를 다룹니다. 날짜마다 분야별 기사 한 편씩, 하루 11편이 쌓입니다. 증시가 쉬는 날에는 직전 거래일 마감 기준으로 정리하고 휴장이라는 사실을 기사에 밝힙니다.</p>
<h2>어떻게 만드나요</h2><p>당시 언론 보도와 정부·공공기관의 공개 통계를 확인해 사실만 추려 직접 서술합니다. 보도마다 수치가 다르면 모두 적고, 확인되지 않은 내용은 쓰지 않습니다. 작성 방식과 점검 절차는 <a href="../editorial/">편집·출처 원칙</a>에, 사진 이용 기준은 <a href="../terms/">이용안내·저작권</a>에 있습니다.</p>
<h2>정정과 문의</h2><p>잘못된 내용이나 사진 권리 문제는 <a href="../contact/">문의·정정 요청</a>으로 알려 주세요. 확인 후 고치고, 중요한 수정은 기사에 정정 사실을 표시합니다.</p>
<h2>광고와 수익</h2><p>이 사이트는 운영비를 충당하기 위해 광고를 게재할 수 있습니다. 광고는 ‘광고’ 표시로 기사와 구분하며, 광고주가 기사 내용에 영향을 주지 않습니다. 자세한 내용은 <a href="../privacy/">개인정보처리방침</a>을 참고하세요.</p>`],
  editorial: ['원칙', '편집·출처 원칙', `${esc(cfg.name)}가 기사를 쓰고 고치는 기준입니다.`, `<h2>작성 방식</h2><p>기사는 당시 언론 보도, 정부·공공기관 발표, 공개 통계 등 확인 가능한 자료를 바탕으로 작성합니다. 초안은 인공지능(AI)의 도움을 받아 만들며, 날짜·수치·인용·고유명사를 출처와 대조하는 점검 절차를 거쳐 게재합니다. 보도 문장을 그대로 옮기지 않고 사실만 추려 직접 서술합니다.</p>
<h2>사실 확인 원칙</h2><ul><li>검색으로 확인된 사실만 씁니다. 확인되지 않은 내용은 쓰지 않습니다.</li><li>보도마다 수치가 다르면 기준을 구분해 모두 적습니다.</li><li>따옴표 안의 발언은 실제 보도에 있는 말만 옮깁니다.</li><li>직접 보도되지 않은 계산값은 계산 방식을 밝힙니다.</li><li>당일 예정 일정은 ‘예정’으로 표기하고, 훗날 알려진 사실은 ‘훗날’ 등으로 구분합니다.</li><li>증시 휴장일은 직전 거래일 기준임을 기사 첫 문장에 밝힙니다.</li></ul>
<h2>출처 표기</h2><p>${SHOW_SRC ? '각 기사 하단에 참고한 매체와 기관을 적습니다. ' : ''}기준일은 기사 상단에 표시하며, 기사 속 수치는 그 시점의 것입니다.${SHOW_POSTER ? ' 영화·음악 기사의 포스터와 앨범 커버는 해당 작품을 소개하는 용도로 쓰며 저작권은 각 권리자에게 있습니다.' : ''}</p>
<h2>사진</h2><p>퍼블릭 도메인, CC0, CC BY, CC BY-SA 등 상업적 이용이 허용된 자유 이용 사진을 사용합니다. 작가와 라이선스는 사진 아래에 표기하고, 행사 당일 사진이 아니면 ‘자료사진’이라고 밝힙니다. 인물 사진은 가급적 쓰지 않습니다.${SHOW_POSTER ? ' 영화·음악 기사에는 작품을 소개하기 위해 포스터와 앨범 커버를 함께 싣고, 그 저작권은 각 권리자에게 있습니다.' : ''}</p>
<h2>정정 정책</h2><p>오류가 확인되면 즉시 고칩니다. 수치·사실을 바꾸는 중요한 수정은 기사 하단에 정정 내용을 남깁니다. 요청은 <a href="../contact/">문의·정정 요청</a>으로 받습니다.</p>
<h2>독립성과 광고</h2><p>광고주나 후원자가 기사 내용에 관여하지 않습니다. 광고는 ‘광고’ 표시로 기사와 구분합니다. 주식·부동산·금융 기사는 당시 상황의 기록이며 투자 권유가 아닙니다.</p>`],
  privacy: ['정책', '개인정보처리방침', `${esc(cfg.name)} 개인정보처리방침`, `<p>${esc(cfg.name)}(이하 ‘사이트’)는 이용자의 개인정보를 소중히 다루며 「개인정보 보호법」 등 관련 법령을 지킵니다. 시행일: ${cfg.published}.</p>
<h2>1. 직접 수집하는 개인정보</h2><p>사이트는 회원가입, 댓글, 구독 신청 기능이 없으며 이용자의 개인정보를 직접 수집하지 않습니다. 문의를 보내시는 경우 연락 수단(이메일 등)과 문의 내용만 응대 목적으로 사용하고, 처리 후 지체 없이 파기합니다.</p>
<h2>2. 자동으로 수집되는 정보</h2><p>사이트는 GitHub Pages를 통해 제공됩니다. 서비스 제공 과정에서 호스팅 사업자(GitHub, Inc.)가 접속 기록(IP 주소, 브라우저 정보, 접속 시각 등)을 처리할 수 있으며, 자세한 내용은 <a href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement">GitHub 개인정보 처리방침</a>을 따릅니다.</p>
<h2>3. 광고와 쿠키</h2><p>사이트는 Google AdSense 등 제3자 광고 서비스를 사용할 수 있습니다. 제3자 광고 사업자는 쿠키를 사용해 이용자의 이 사이트 및 다른 사이트 방문 기록을 바탕으로 광고를 게재할 수 있습니다. Google의 광고 쿠키 사용으로 Google과 파트너는 이용자의 방문 정보를 바탕으로 광고를 제공합니다.</p>
<ul><li>이용자는 <a href="https://adssettings.google.com">Google 광고 설정</a>에서 맞춤 광고를 끌 수 있습니다.</li><li><a href="https://www.aboutads.info/choices/">aboutads.info</a>에서 다른 사업자의 맞춤 광고도 거부할 수 있습니다.</li><li>Google의 광고 기술 정책은 <a href="https://policies.google.com/technologies/ads">여기</a>에서 볼 수 있습니다.</li><li>브라우저 설정에서 쿠키 저장을 차단하거나 삭제할 수 있습니다. 이 경우 일부 광고가 맞춤형이 아니게 되며 사이트 이용에는 지장이 없습니다.</li></ul>
<h2>4. 외부 링크</h2><p>사이트에는 외부 사이트로 연결되는 링크가 있습니다. 외부 사이트의 개인정보 처리는 해당 사이트의 방침을 따릅니다.</p>
<h2>5. 아동의 개인정보</h2><p>사이트는 만 14세 미만 아동의 개인정보를 수집하지 않습니다.</p>
<h2>6. 방침 변경</h2><p>방침이 바뀌면 이 페이지에 시행일과 함께 공지합니다.</p>
<h2>7. 문의</h2><p>개인정보 관련 문의는 ${contactLine}로 보내 주세요.</p>`],
  terms: ['안내', '이용안내·저작권', `${esc(cfg.name)} 이용안내와 저작권`, `<h2>콘텐츠 저작권</h2><p>사이트의 기사 문장과 구성은 ${esc(cfg.name)}가 직접 작성한 것입니다. 출처와 링크를 밝히면 짧게 인용할 수 있으며, 전문을 복제해 배포하거나 상업적으로 재사용하려면 사전에 문의해 주세요.</p>
<h2>사진의 권리</h2><p>사진은 각 작가의 저작물이며 CC0, CC BY, CC BY-SA 또는 퍼블릭 도메인 조건에 따라 사용합니다.${SHOW_POSTER ? ' 영화 포스터와 앨범 커버의 저작권은 각 제작·배급사와 음반사에 있습니다.' : ''} 사진을 다시 쓰려면 사진 아래 표기된 작가와 라이선스 조건을 따라야 합니다.</p>
<h2>사실 정보와 인용</h2><p>사실 자체는 저작권의 보호 대상이 아니지만, 참고한 매체와 기관은 기사 하단에 밝힙니다. 따옴표 안의 발언은 당시 보도에서 가져온 것입니다.</p>
<h2>저작권 침해 신고</h2><p>사이트의 콘텐츠가 권리를 침해한다고 생각하시면 <a href="../contact/">문의·정정 요청</a>으로 해당 페이지 주소, 권리자 정보, 침해 내용을 알려 주세요. 확인되는 대로 신속히 수정하거나 삭제합니다.</p>
<h2>면책</h2><p>정확성을 위해 노력하지만 모든 내용의 완전성을 보증하지는 않습니다. 주식·부동산·금융·경제 기사는 당시 상황의 기록이며 투자나 거래를 권유하지 않습니다. 이 정보를 바탕으로 한 판단과 결과에 대한 책임은 이용자 본인에게 있습니다.</p>`],
  contact: ['문의', '문의·정정 요청', '기사 오류 제보, 정정 요청, 저작권·광고·제휴 문의를 받습니다.', `<p>${contactLine}로 알려 주세요.</p>
<h2>정정 요청</h2><p>해당 기사 주소, 틀린 부분, 바른 내용과 근거 자료를 함께 보내 주시면 확인 후 고칩니다.</p>
<h2>저작권 신고</h2><p>권리자임을 알 수 있는 정보와 해당 페이지 주소, 침해 내용을 보내 주세요. 확인 후 신속히 조치합니다.</p>
<h2>응대 시간</h2><p>영업일 기준 3일 안에 답변하는 것을 목표로 합니다.</p>`]
};
for (const p of PAGES) {
  const [kick, h, desc, inner] = info[p];
  await write(`${p}/index.html`, layout({ depth: 1, title: `${h.replace(/<[^>]+>/g, '')} - ${cfg.name}`, desc: desc.replace(/<[^>]+>/g, ''), canon: `/${p}/`, body: prose(kick, h, inner) }));
}

// 404 (절대 경로 사용)
await write('404.html', layout({
  depth: 0, abs: true, title: `페이지를 찾을 수 없습니다 - ${cfg.name}`, desc: '요청하신 페이지가 없습니다.', canon: '/', noindex: true,
  body: `<div class="prose"><div class="kick">404</div><h2 class="ct">페이지를 찾을 수 없습니다</h2><p><a href="${BASEPATH}/">홈으로</a> 또는 <a href="${BASEPATH}/archive/">지난 기사</a>에서 찾아보세요.</p></div>`
}).replace('<script src="' + BASEPATH + '/assets/app.js?v=' + ASSETV + '"></script>', ''));

// sitemap / robots / rss / ads.txt / CNAME / .nojekyll
const urls = ['/', '/archive/', ...PAGES.map(p => `/${p}/`), ...CATS.map(c => `/${c[1]}/`), ...articles.map(a => `/${a.date}/${a.slug}/`)];
await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
await write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
await write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(cfg.name)}</title><link>${SITE}/</link><description>${esc(cfg.tagline)}</description><language>ko</language>\n${articles.slice().sort((x, y) => (x.date < y.date ? 1 : -1)).map(a => `<item><title>${esc(a.title)}</title><link>${SITE}/${a.date}/${a.slug}/</link><guid>${SITE}/${a.date}/${a.slug}/</guid><description>${esc(a.sub)}</description></item>`).join('\n')}\n</channel></rss>\n`);
if (ADS && ADS.client.startsWith('ca-pub-')) await write('ads.txt', `google.com, ${ADS.client.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`); else await fs.rm(path.join(ROOT, 'ads.txt'), { force: true });
await write('.nojekyll', '');
if (cfg.domain) await write('CNAME', cfg.domain + '\n'); else await fs.rm(path.join(ROOT, 'CNAME'), { force: true });
console.log('built', articles.length, 'articles; site =', SITE, '; ads =', ADS ? 'on' : 'off');
