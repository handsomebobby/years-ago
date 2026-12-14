// 주식 기사용 시장 데이터(src/market.json) 갱신 스니펫. Aside REPL에서 실행(fetch 필요). 사용: DATES=['2016-12-16'] 로 바꿔 실행
// 데이터: 종목 종가 = Daum Finance(미조정), 지수 = Yahoo Finance(^KS11, ^KQ11), 상장 후 폐지된 종목(CJ E&M 등)은 Naver siseJson
// 시총 순위 = 종가 x 상장주식수(src/market_cands.json, 2017.6 네이버 스냅샷 기준, 삼성전자우는 19,853,734주로 보정)
const ROOT = 'C:/Users/lunaplug/.aside/u/0/projects/years/years-ago';
const DATES = ['2016-12-16'];            // 새 기사 날짜. 휴장일이면 TRADE에 직전 거래일을 지정
const TRADE = {};                         // 예: {'2016-12-17':'2016-12-16'}
const HD = { Referer: 'https://finance.daum.net/quotes/A005930', 'User-Agent': 'Mozilla/5.0' };
const cands = JSON.parse(await fs.readFile(ROOT + '/src/market_cands.json', 'utf8'));
// 미래 날짜는 queue/(git 제외 보관함)에 쌓고, tools/publish.mjs가 공개일에 src/market.json 으로 옮긴다
const MQ = ROOT + '/queue/market.json';
await fs.mkdir(ROOT + '/queue', { recursive: true });
const market = JSON.parse(await fs.readFile((await fs.stat(MQ).catch(() => null)) ? MQ : ROOT + '/src/market.json', 'utf8'));
const last = DATES.map(d => TRADE[d] || d).sort().at(-1);
for (const c of cands) {
  c.days = {};
  if (c.src === 'naver') {
    const r = await fetch('https://api.finance.naver.com/siseJson.naver?symbol=' + c.code + '&requestType=1&startTime=20160725&endTime=' + last.replace(/-/g, '') + '&timeframe=day', { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const arr = JSON.parse((await r.text()).trim().replace(/'/g, '"')).slice(1); let prev = null;
    for (const x of arr) { const d = x[0].slice(0, 4) + '-' + x[0].slice(4, 6) + '-' + x[0].slice(6, 8); if (prev != null) c.days[d] = [x[4], x[4] - prev, (x[4] - prev) / prev]; prev = x[4]; }
  } else {
    const r = await fetch('https://finance.daum.net/api/charts/A' + c.code + '/days?limit=3000&adjusted=false', { headers: HD });
    for (const x of (await r.json()).data || []) c.days[x.date] = [x.tradePrice, x.changePrice, x.changeRate];
  }
}
for (const [name, sym] of [['KOSPI', '%5EKS11'], ['KOSDAQ', '%5EKQ11']]) {
  const r = await fetch('https://query1.finance.yahoo.com/v8/finance/chart/' + sym + '?period1=1472000000&period2=' + (Math.floor(Date.now() / 1000) + 86400) + '&interval=1d', { headers: { 'User-Agent': 'Mozilla/5.0' } });
  const res = (await r.json()).chart.result[0];
  market.index[name] = res.timestamp.map((t, i) => [new Date((t + 9 * 3600) * 1000).toISOString().slice(0, 10), Math.round(res.indicators.quote[0].close[i] * 100) / 100]).filter(x => x[1] && x[0] >= '2016-09-01' && x[0] <= last);
}
for (const d of DATES) {
  const td = TRADE[d] || d; market.top[d] = { tradeDate: td };
  for (const m of ['KOSPI', 'KOSDAQ']) {
    market.top[d][m] = cands.filter(c => c.mkt === m && c.days[td]).map(c => ({ ...c, cap: c.days[td][0] * c.shares })).sort((a, b) => b.cap - a.cap).slice(0, 10)
      .map(c => ({ code: c.code, name: c.name, close: c.days[td][0], chg: c.days[td][1], rate: Math.round(c.days[td][2] * 10000) / 100 }));
  }
}
await fs.writeFile(MQ, JSON.stringify(market));
console.log(DATES.map(d => d + ' ' + market.top[d].KOSPI[0].name + ' ' + market.top[d].KOSPI[0].close + ' / ' + market.top[d].KOSDAQ[0].name).join('\n'));
