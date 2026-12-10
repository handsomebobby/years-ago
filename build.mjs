// node build.mjs  -> 루트에 정적 HTML 생성 (GitHub Pages가 그대로 서빙)
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const cfg = JSON.parse(await fs.readFile(path.join(ROOT, 'src/site.config.json'), 'utf8'));
const content = JSON.parse(await fs.readFile(path.join(ROOT, 'src/content.json'), 'utf8'));
const CATS = [['국내', 'domestic'], ['세계', 'world'], ['사회', 'society'], ['경제', 'economy'], ['주식', 'stock'], ['부동산', 'realestate'], ['정치', 'politics'], ['문화', 'culture']];
const SITE = (cfg.domain ? 'https://' + cfg.domain : cfg.url).replace(/\/$/, '');
const BASEPATH = new URL(SITE).pathname.replace(/\/$/, ''); // '/years-ago' 또는 ''
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dateKo = d => { const [y, m, dd] = d.split('-').map(Number); return `${y}년 ${m}월 ${dd}일 ${WD[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()]}요일`; };
const ago = d => `${cfg.baseYear - Number(d.slice(0, 4))}년 전`;
const articles = content.articles.map(a => ({ ...a, image: a.images[0].file, caption: a.images[0].caption, poster: !!a.images[0].poster }));
const dates = Object.keys(content.dates).sort().reverse();
const byDate = d => CATS.map(c => articles.find(a => a.date === d && a.cat === c[0])).filter(Boolean);

// 빌드 결과 정리
for (const d of [...dates, ...CATS.map(c => c[1]), 'archive', 'about', 'data', 'assets']) await fs.rm(path.join(ROOT, d), { recursive: true, force: true });
await fs.mkdir(path.join(ROOT, 'data'), { recursive: true });
await fs.mkdir(path.join(ROOT, 'assets'), { recursive: true });
await fs.copyFile(path.join(ROOT, 'src/style.css'), path.join(ROOT, 'assets/style.css'));
await fs.copyFile(path.join(ROOT, 'src/app.js'), path.join(ROOT, 'assets/app.js'));
await fs.writeFile(path.join(ROOT, 'data/articles.json'), JSON.stringify({
  dates: content.dates, cats: CATS,
  articles: articles.map(({ date, cat, slug, title, image, caption, poster }) => ({ date, cat, slug, title, image, caption, poster }))
}));

const write = async (rel, html) => { const f = path.join(ROOT, rel); await fs.mkdir(path.dirname(f), { recursive: true }); await fs.writeFile(f, html); };

function layout({ depth, title, desc, canon, body, ogImage, type = 'website', ld, abs = false }) {
  const up = abs ? BASEPATH + '/' : '../'.repeat(depth);
  const chips = CATS.map(c => `<a href="${up}${c[1]}/">${c[0]}</a>`).join('') + `<a href="${up}archive/">전체</a><a href="${up}about/">소개</a>`;
  const full = canon ? SITE + canon : SITE + '/';
  const og = ogImage ? SITE + '/img/' + ogImage : '';
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${full}">
<meta property="og:type" content="${type}"><meta property="og:site_name" content="${esc(cfg.name)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${full}">${og ? `<meta property="og:image" content="${og}">` : ''}
<meta name="twitter:card" content="${og ? 'summary_large_image' : 'summary'}">
<link rel="alternate" type="application/rss+xml" title="${esc(cfg.name)}" href="${up}feed.xml">
<link rel="stylesheet" href="${up}assets/style.css">${ld ? `\n<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''}
</head><body><div class="wrap">
<header class="mast"><a class="logo" href="${up}">${esc(cfg.name)}</a><div class="d">${esc(cfg.tagline)}</div></header>
<nav class="chips">${chips}</nav>
${body}
<footer>
<div>${esc(cfg.name)} · 5년 전, 10년 전 오늘의 뉴스를 다시 읽습니다. 당시 보도를 바탕으로 정리한 기록이며, 수치와 표현은 해당 시점 기준입니다.</div>
<div>사진은 퍼블릭 도메인·CC0 또는 CC BY-SA 등 자유 이용 허락 자료이며, 출처는 각 사진 아래에 표기합니다. 행사 당일 촬영이 아닌 사진은 ‘자료사진’으로 표기합니다. 영화·드라마·공연 포스터의 저작권은 각 제작·배급·방송사 등 권리자에게 있으며, 작품 소개 목적으로만 게재합니다. 오류 제보는 <a href="https://github.com/${cfg.repo}/issues">GitHub 이슈</a>로 부탁드립니다.</div>
</footer></div>
<script src="${up}assets/app.js"></script></body></html>`;
}

// 홈
await write('index.html', layout({
  depth: 0, title: `${cfg.name} - ${cfg.tagline}`,
  desc: '5년 전, 10년 전 오늘 어떤 일이 있었을까. 같은 날의 국내·세계·사회·경제·주식·정치 기사를 나란히 봅니다.',
  canon: '/', body: '<main id="home"><noscript><p class="banner">자바스크립트를 켜면 오늘의 기사가 보입니다. <a href="archive/">전체 기사 보기</a></p></noscript></main>'
}));

// 기사
const jsonLdFor = a => ({
  '@context': 'https://schema.org', '@type': 'NewsArticle', headline: a.title, datePublished: a.date, inLanguage: 'ko',
  image: [SITE + '/img/' + a.image], publisher: { '@type': 'Organization', name: cfg.name }, mainEntityOfPage: `${SITE}/${a.date}/${a.slug}/`
});
for (const a of articles) {
  const other = articles.find(x => x.cat === a.cat && x.date.slice(5) === a.date.slice(5) && x.date !== a.date);
  const list = byDate(a.date), i = list.indexOf(a), prev = list[i - 1], next = list[i + 1];
  const body = `<article class="art">
<div class="kick"><span class="tg">${a.cat}</span> ${ago(a.date)} · ${dateKo(a.date)}</div>
<h1>${esc(a.title)}</h1>
<p class="sub">${esc(a.sub)}</p>
<div class="by">${esc(cfg.name)} · 기준일 ${a.date.replace(/-/g, '.')}</div>
<div class="nums">${a.nums.map(n => `<div><b>${esc(n[0])}</b><span>${esc(n[1])}</span></div>`).join('')}</div>
${a.images.map(im => `<figure${im.poster ? ' class="poster"' : ''}><img src="../../img/${im.file}" alt="${esc(a.cat)} 기사 사진" loading="lazy"><figcaption>${esc(im.caption)}</figcaption></figure>`).join('')}
${a.paras.map(p => `<p class="b">${esc(p)}</p>`).join('')}
<div class="src">출처: ${esc(a.sources)}</div>
${other ? `<a class="other" href="../../${other.date}/${other.slug}/"><span class="yr">같은 분야, ${ago(other.date)} (${other.date.slice(0, 4)})</span><b>${esc(other.title)}</b></a>` : ''}
<div class="pn">${prev ? `<a href="../${prev.slug}/">‹ ${prev.cat}</a>` : '<span></span>'}${next ? `<a href="../${next.slug}/">${next.cat} ›</a>` : '<span></span>'}</div>
</article>`;
  await write(`${a.date}/${a.slug}/index.html`, layout({
    depth: 2, title: `${a.title} - ${cfg.name}`, desc: a.sub, canon: `/${a.date}/${a.slug}/`, body, ogImage: a.image, type: 'article', ld: jsonLdFor(a)
  }));
}

// 카테고리
for (const [name, slug] of CATS) {
  const list = articles.filter(a => a.cat === name).sort((x, y) => (x.date < y.date ? 1 : -1));
  const body = `<div class="kick">카테고리</div><h2 class="ct">${name}</h2><div class="two">${list.map(a => `<a class="cd2" href="../${a.date}/${a.slug}/"><div class="yr">${ago(a.date)} · ${a.date.slice(0, 4)}</div><img${a.poster ? ' class="pz"' : ''} src="../img/${a.image}" alt="" loading="lazy"><h3>${esc(a.title)}</h3><div class="sb">${esc(a.sub)}</div></a>`).join('')}</div>`;
  await write(`${slug}/index.html`, layout({ depth: 1, title: `${name} - ${cfg.name}`, desc: `${name} 분야의 5년 전, 10년 전 오늘 기사 모음`, canon: `/${slug}/`, body }));
}

// 아카이브
{
  const body = `<div class="kick">전체</div><h2 class="ct">지난 기사</h2>` + dates.map(d => `<section class="al"><h3>${dateKo(d)} · ${ago(d)}</h3>${byDate(d).map(a => `<a href="../${a.date}/${a.slug}/"><span class="tg">${a.cat}</span>${esc(a.title)}</a>`).join('')}</section>`).join('');
  await write('archive/index.html', layout({ depth: 1, title: `지난 기사 - ${cfg.name}`, desc: '지금까지 정리한 날짜별 기사 목록', canon: '/archive/', body }));
}

// 소개
await write('about/index.html', layout({
  depth: 1, title: `소개 - ${cfg.name}`, desc: `${cfg.name}는 5년 전, 10년 전 오늘의 뉴스를 다시 읽는 블로그입니다.`, canon: '/about/',
  body: `<div class="prose"><div class="kick">소개</div><h2 class="ct">${esc(cfg.name)}는</h2>
<p>오늘과 같은 날짜, 5년 전과 10년 전에 어떤 일이 있었는지 국내·세계·사회·경제·주식·부동산·정치·문화 여덟 분야로 정리합니다. 당시 보도와 공개 통계를 바탕으로 쓰며, 기준 시점의 수치를 그대로 적습니다.</p>
<h2>사진 이용</h2><p>퍼블릭 도메인, CC0, 또는 CC BY-SA 등 자유 이용 허락 자료만 씁니다. 라이선스가 요구하는 출처는 사진 아래에 적습니다.</p>
<h2>정정 요청</h2><p>잘못된 내용은 <a href="https://github.com/${cfg.repo}/issues">GitHub 이슈</a>로 알려 주세요. 확인 후 고칩니다.</p></div>`
}));

// 404 (절대 경로 사용)
await write('404.html', layout({
  depth: 0, abs: true, title: `페이지를 찾을 수 없습니다 - ${cfg.name}`, desc: '요청하신 페이지가 없습니다.', canon: '/',
  body: `<div class="prose"><div class="kick">404</div><h2 class="ct">페이지를 찾을 수 없습니다</h2><p><a href="${BASEPATH}/">홈으로</a> 또는 <a href="${BASEPATH}/archive/">지난 기사</a>에서 찾아보세요.</p></div>`
}).replace('<script src="' + BASEPATH + '/assets/app.js"></script>', ''));

// sitemap / robots / rss / CNAME / .nojekyll
const urls = ['/', '/archive/', '/about/', ...CATS.map(c => `/${c[1]}/`), ...articles.map(a => `/${a.date}/${a.slug}/`)];
await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
await write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
await write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(cfg.name)}</title><link>${SITE}/</link><description>${esc(cfg.tagline)}</description><language>ko</language>\n${articles.slice().sort((x, y) => (x.date < y.date ? 1 : -1)).map(a => `<item><title>${esc(a.title)}</title><link>${SITE}/${a.date}/${a.slug}/</link><guid>${SITE}/${a.date}/${a.slug}/</guid><description>${esc(a.sub)}</description></item>`).join('\n')}\n</channel></rss>\n`);
await write('.nojekyll', '');
if (cfg.domain) await write('CNAME', cfg.domain + '\n'); else await fs.rm(path.join(ROOT, 'CNAME'), { force: true });
console.log('built', articles.length, 'articles; site =', SITE);



