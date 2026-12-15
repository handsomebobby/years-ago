// 공유(OG) 이미지 생성: Aside REPL에서 실행. og/{날짜}/{slug}.jpg 가 없으면 만들고, og/home/{날짜}.jpg(홈용)도 만든다. 이미 있는 파일은 건너뛴다.
// 디자인 C: 어두운 사진 배경 + 왼쪽 위 '오늘 2026.MM.DD' 작게 + '10년 전' 알약 + 10년 전 날짜(2016.MM.DD) 크게 + 분야 태그와 제목.
const ROOT = 'C:/Users/lunaplug/.aside/u/0/projects/years/years-ago';
const FORCE = false; // true면 전부 다시 생성
const content = JSON.parse(await fs.readFile(ROOT + '/src/content.json', 'utf8'));
const cfg = JSON.parse(await fs.readFile(ROOT + '/src/site.config.json', 'utf8'));
const SER = "'Noto Serif KR','Nanum Myeongjo',Batang,'Malgun Gothic',serif", SAN = "'Malgun Gothic','Apple SD Gothic Neo',system-ui,sans-serif";
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const exists = async f => !!(await fs.stat(f).catch(() => null));
const firstImg = a => ((cfg.showPosters === true ? a.images : a.images.filter(i => !i.poster)).concat(a.images)[0]).file;
const dates = Object.keys(content.dates).sort().reverse();
const jobs = [];
for (const a of content.articles) jobs.push({ out: 'og/' + a.date + '/' + a.slug + '.jpg', date: a.date, tag: a.cat, title: a.title, img: firstImg(a) });
// 보관함(queue)의 미래 날짜 기사 이미지는 queue/og 에 만든다(공개일에 publish.mjs가 og/ 로 옮김)
const qc0 = (await exists(ROOT + '/queue/content.json')) ? JSON.parse(await fs.readFile(ROOT + '/queue/content.json', 'utf8')) : null;
if (qc0) for (const a of qc0.articles) jobs.push({ out: 'queue/og/' + a.date + '/' + a.slug + '.jpg', date: a.date, tag: a.cat, title: a.title, img: firstImg(a) });
// 홈 공유 이미지는 날짜별로 미리 만든다(og/home/{날짜}.jpg, 보관함 날짜는 queue/og/home/). 서버(GitHub Actions)에는 브라우저가 없어서 미리 만들어 둬야 한다.
const heroOf = (c, d) => c.articles.find(a => a.date === d && a.cat === c.dates[d].hero);
const HOMET = '오늘과 같은 날, 10년 전에는 어떤 일이 있었을까';
for (const d of Object.keys(content.dates)) { const h = heroOf(content, d); if (h) jobs.push({ out: 'og/home/' + d + '.jpg', date: d, tag: '', title: HOMET, img: firstImg(h) }); }
if (qc0) for (const d of Object.keys(qc0.dates)) { const h = heroOf(qc0, d); if (h) jobs.push({ out: 'queue/og/home/' + d + '.jpg', date: d, tag: '', title: HOMET, img: firstImg(h) }); }
// 신문 제호(사이트 상단과 같은 구성): 이중선 + 가운데 제호 + 양쪽 귀 박스
const earBox = (side, a, b, red) => '<div style="position:absolute;' + side + ':56px;top:44px;width:150px;height:58px;border:1.5px solid #e9e4d6;text-align:center;font-family:' + SER + ';line-height:1.25"><div style="font-weight:900;font-size:' + (red ? 24 : 21) + 'px;color:' + (red ? '#ff8a80' : '#fff') + ';margin:4px 14px 0;border-bottom:1px solid #e9e4d6;padding-bottom:2px">' + a + '</div><div style="font-weight:700;font-size:15px;color:#e9e4d6;margin-top:3px">' + b + '</div></div>';
const MAST = '<div style="position:absolute;left:56px;right:56px;top:28px;height:6px;border-top:4px solid #f3edda;border-bottom:1px solid #f3edda"></div>' +
  '<div style="position:absolute;left:56px;right:56px;top:112px;height:6px;border-top:1px solid #f3edda;border-bottom:4px solid #f3edda"></div>' +
  earBox('left', '10년 전', '오늘의 뉴스', true) + earBox('right', '매일 0시', '발행', false) +
  '<div style="position:absolute;left:0;right:0;top:36px;text-align:center;font:900 70px/1.1 ' + SER + ';letter-spacing:-.04em;color:#f3edda">그해 오늘</div>';
const pv = await openTab('about:blank'); await pv.setViewportSize({ width: 1200, height: 630 });
let made = 0;
for (const j of jobs) {
  const outF = ROOT + '/' + j.out;
  if (!FORCE && !j.force && await exists(outF)) continue;
  const imgF = (j.out.startsWith('queue/') && await exists(ROOT + '/queue/img/' + j.img)) ? ROOT + '/queue/img/' + j.img : ROOT + '/img/' + j.img;
  const b64 = (await fs.readFile(imgF)).toString('base64');
  const y = Number(j.date.slice(0, 4)), md = j.date.slice(5).replace('-', '.');
  const n = cfg.baseYear - y;
  const html = '<!doctype html><html><head><meta charset="utf-8"><style>*{box-sizing:border-box;margin:0}html,body{width:1200px;height:630px;overflow:hidden}body{position:relative;background:#16120d;color:#fff;font-family:' + SAN + '}.t{font-family:' + SER + '}</style></head><body>' +
    '<div style="position:absolute;inset:0;background:url(data:image/jpeg;base64,' + b64 + ') center/cover;opacity:.28"></div>' +
    MAST +
    '<div style="position:absolute;left:56px;top:140px;font:700 26px ' + SAN + ';color:#cfc8b6">오늘 <span style="font-size:34px;font-weight:800;color:#fff;margin-left:8px">' + cfg.baseYear + '.' + md + '</span></div>' +
    '<div style="position:absolute;left:56px;top:196px;width:1088px;display:flex;align-items:center;gap:20px"><div style="flex:1;height:3px;background:#8a1c1c"></div><div style="font:900 26px ' + SAN + ';background:#8a1c1c;padding:6px 22px;border-radius:999px">' + n + '년 전</div><div style="width:0;height:0;border-left:16px solid #8a1c1c;border-top:10px solid transparent;border-bottom:10px solid transparent"></div></div>' +
    '<div class="t" style="position:absolute;left:46px;top:222px;font-size:196px;font-weight:900;letter-spacing:-.05em;line-height:1.05">' + y + '.' + md + '</div>' +
    '<div id="tt" class="t" style="position:absolute;left:56px;right:56px;bottom:44px;font-size:34px;font-weight:800;line-height:1.4;border-top:1px solid rgba(255,255,255,.35);padding-top:22px">' +
    (j.tag ? '<span style="font:800 19px ' + SAN + ';background:#8a1c1c;padding:2px 12px;margin-right:12px;vertical-align:4px">' + esc(j.tag) + '</span>' : '') + esc(j.title) + '</div>' +
    '<script>var e=document.getElementById("tt"),s=34;while(e.getBoundingClientRect().height>34*1.4*2+24&&s>22){s--;e.style.fontSize=s+"px";}<\/script></body></html>';
  await pv.evaluate(p => { document.open(); document.write(p); document.close(); }, html);
  await sleep(250);
  await fs.mkdir(path.dirname(outF), { recursive: true });
  await pv.screenshot({ path: outF }); made++;
}
await closeTab(pv);
console.log('og images made:', made, 'of', jobs.length);
