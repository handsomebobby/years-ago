# 기사 작성 가이드 (그해 오늘)

## 작업 단위
- 한 날짜(MM-DD)당 10년 전 기사 11편. (5년 전 기사는 2026-12-14에 폐기, 10년 전만 운영)
- 카테고리/slug: 국내 domestic, 세계 world, 정치 politics, 사회 society, 경제 economy, 금융 finance, 산업 industry, 주식 stock, 부동산 realestate, IT/과학 tech, 문화 culture(영화·음악·공연·방송·출판 등).
- 금융: 금리·은행·보험·카드·가계부채·환율·금융당국 정책·연준 등(주가지수는 주식 기사 담당). 산업: 기업·제조업·자동차·조선·철강·반도체·에너지·유통·수출입 통계. IT/과학: 스마트폰·인터넷·게임·통신·AI·보안·우주·과학·의료기술. 같은 날 경제·금융·산업 기사는 소재가 겹치지 않게 나눈다.
- 부동산: 전국 주택가격·대출·세제·분양 등 당일 또는 직전 주 보도된 시장 동향과 통계. 문화: 박스오피스·시청률·차트·공연·전시 등 확인 가능한 사실. 인물 사진은 피하고 장소·사물 등 권리 문제가 없는 자유 이용 사진을 쓴다(연예인 초상권·명예훼손 주의, 포스터 금지).
- `src/content.json`의 `dates`에 날짜 객체 `{headline, hero, stats:[[라벨,값]x3]}`, `articles`에 기사 추가.
- 기사 스키마: `date, cat, slug, title, sub, nums[[값,설명]x3~4], images[{file,caption}], paras[], sources(문자열)`.

## 사실 확인
- WebSearch/WebFetch로 확인된 사실만 쓴다. 숫자·고유명사·인용은 출처 그대로. 확인 안 되면 쓰지 않는다.
- 인용문은 실제 보도에 있는 발언만. 보도마다 수치가 다르면 모두 병기한다.
- 직접 보도되지 않은 계산값은 "가정하면" 등으로 밝힌다.
- 당일 예정 일정은 "예정"으로 표기. 훗날 알려진 사실을 넣을 때는 "훗날", "사후 집계" 등으로 밝힌다.
- 증시 휴장일(주말·공휴일)에는 직전 거래일 마감 기준으로 쓰고 첫 문장에 휴장임을 밝힌다. 같은 연도의 전날 주식 기사와 각도가 겹치지 않게 한다.

## 문체: 30년차 기자
- 역피라미드. 첫 문단 한두 문장에 누가·무엇·얼마. 군더더기·감탄·과장 금지.
- 단문(60자 안팎), "~했다/~됐다/~밝혔다". 수치에는 전일·전주·역대 같은 비교 기준.
- 출처는 문장 안에 "중앙방역대책본부에 따르면"처럼. 단정 못 하면 "~로 알려졌다", "확인되지 않았다".
- 현장 한두 문장, 배경 한 문단, 전망 한 문단, 마지막은 "~가 관건이다" 식 절제된 마무리.
- 문단 4~6개, 문단당 2~4문장. 제목은 명사형 중심, 40~55자. 부제는 한 문장.
- 감정적·평가적 형용사 지양. 양측 입장이 있으면 병기.

## 사진
- 카테고리당 1장 이상. 퍼블릭 도메인/CC0 우선, 현장감이 필요하면 CC BY·CC BY-SA 허용(출처 표기).
- Wikimedia Commons에서 라이선스·작가 확인. Node fetch가 429로 막히면 브라우저 탭(openTab)으로 받는다.
- `img/`에 가로 1600px 이하 JPG(400KB 이하), 파일명 `d{YY}{MM}{DD}_이름.jpg` 형태로 중복 방지. 기존 사진 재사용 금지(img/ 폴더 목록 확인).
- 캡션: `설명(자료사진, 연월). 사진: 작가 · 라이선스 (Wikimedia Commons)`. 행사 당일 사진이 아니면 반드시 "자료사진".

## 배포
1. `src/content.json` 갱신 후 JSON 유효성 확인
2. `node build.mjs`
3. `git add -A; git commit; git push` (main, GitHub Pages 자동 배포)
4. 약 1분 뒤 https://geuhaeoneul.com/{날짜}/{slug}/ 가 200인지 확인
- 홈은 KST 기준 오늘의 -10년 날짜를 찾고, 없으면 가장 최근 날짜로 폴백한다.

## 광고 승인 기준 (애드센스) - 중요
- 이 사이트는 광고(애드센스)를 달 계획이다. 따라서 **모든 이미지는 상업적 이용이 허용된 자유 이용 사진만** 쓴다: 퍼블릭 도메인, CC0, CC BY, CC BY-SA. CC BY-NC, CC BY-ND, 'fair use' 파일, 공식 포스터·스틸컷·방송 캡처·뉴스 사진은 쓰지 않는다.
- 영화·드라마·공연 기사도 포스터를 쓰지 말고 극장·촬영지·공연장 등 장소나 사물 사진(자유 이용)을 쓴다. 인물 사진은 가급적 쓰지 않는다. 사진 속 간판·포스터가 두드러지게 나오는 사진은 피한다.
- 기사는 보도 문장을 그대로 옮기지 말고 사실만 추려 직접 서술한다(저작권). 모든 기사 하단에 출처를 적는다. 얇은 기사(문단 4개 미만, 수치 없는 기사)를 만들지 않는다.
- 주식·부동산·경제·금융 기사에 투자 권유 표현을 쓰지 않는다.
- 사이트 정보 페이지(about, editorial, privacy, terms, contact)는 build.mjs가 생성한다. 기사 작성 작업에서는 건드리지 않는다.

## 주식 기사 필수 요소: 지수 차트 + 시총 상위 10종목
- 주식(stock) 기사에는 build.mjs가 코스피·코스닥 최근 60거래일 종가 차트(SVG)와 시가총액 상위 10종목 표(종가·전일비·등락률)를 자동으로 붙인다. 데이터는 `src/market.json`의 `top[날짜]`와 `index`에 있어야 표시된다.
- 새 날짜를 추가할 때마다 `tools/market_update.repl.js`를 Aside REPL에서 실행해(DATES, 휴장일이면 TRADE 지정) market.json을 갱신한 뒤 빌드한다. 종목 후보와 상장주식수는 `src/market_cands.json`.
- 시총 순위는 종가 x 상장주식수 추정치다. 순위 경계(코스닥 9~12위)는 근소해 달라질 수 있다.

## 공유(OG) 이미지 - 필수
- 기사를 공유하면 '10년 전 날짜'가 크게 보이는 이미지(디자인 C)가 미리보기로 뜬다. 파일은 `og/{날짜}/{slug}.jpg`, 홈은 `og/home.jpg`.
- 새 기사를 추가한 뒤 빌드 전에 `tools/og_render.repl.js`를 Aside REPL에서 실행해 빠진 이미지를 만든다(홈 이미지는 매번 오늘 날짜로 다시 만든다). 기존 이미지를 다시 만들려면 FORCE=true.
- build.mjs는 og 폴더를 지우지 않으며, 이미지가 없으면 미리보기가 깨지므로 커밋에 og/ 를 반드시 포함한다.

## 예약 공개 (가장 중요) - 미래 날짜 기사는 사이트에 올리지 않는다
- 기사는 '10년 전 날짜'의 공개일 한국시간 0시에 노출돼야 한다(예: 2016-12-15 기사는 2026-12-15 0시). 하루 전에 만들어 두더라도 그 전에는 페이지·목록·sitemap·RSS·og 이미지 어디에도 나오면 안 된다.
- 사이트는 GitHub Actions(.github/workflows/pages.yml)가 빌드·배포한다(Pages 소스 = GitHub Actions). 컴퓨터가 꺼져 있어도 서버가 매일 UTC 15시대(한국 0시대)에 여러 번 돌며 공개일이 된 기사를 공개한다. 푸시할 때도 돈다.
- 새 날짜 기사는 **git에 평문으로 올리지 않고 보관함 `queue/`(gitignore)** 에 둔다: `queue/content.json`({dates, articles}), `queue/img/`(사진), `queue/market.json`(주식 데이터, market_update 스니펫이 자동으로 여기에 씀), `queue/og/`(공유 이미지: 기사별 og/{날짜}/{slug}.jpg + 홈용 og/home/{날짜}.jpg, og_render 스니펫이 자동 생성).
- 보관함을 서버로 보내는 법: `node tools/queue_pack.mjs` 로 queue/ 를 암호화한 `queue.enc` 를 만들고 커밋·푸시한다(키는 로컬 `.queue_key`, 서버는 Actions 시크릿 QUEUE_KEY. 키 파일은 절대 커밋·출력하지 말 것). queue/ 내용이 바뀔 때마다 다시 pack 한다.
- 서버 동작: queue.enc 복호화 -> `tools/publish.mjs`(공개일 이하를 src/content.json, img/, og/, src/market.json 으로 이동) -> `node build.mjs` -> 사이트 배포. build.mjs에는 오늘의 10년 전보다 미래 날짜를 빌드에서 빼는 안전장치(TODAY_OLD)도 있다. 공개 저장소의 src/content.json 에 미래 날짜를 직접 넣지 말 것.
- 정리(가끔): 날짜가 지난 항목은 로컬에서 `git pull` -> `node tools/publish.mjs` -> 커밋 -> `node tools/queue_pack.mjs` -> 푸시하면 저장소 상태가 서버 결과와 맞춰지고 queue.enc도 작아진다. 안 해도 서버는 정상 동작한다.
- 서버에는 브라우저가 없으므로 공유 이미지는 반드시 미리 만들어 queue/og 에 둔다(홈용 이미지 포함). queue/ 와 .queue_key 는 이 컴퓨터에만 있으니 삭제하지 말 것(키를 잃으면 queue.enc를 못 푼다).
## 2026-12-15 표시 옵션 (최신 지시가 앞선 지시를 대체)
- site.config.json 플래그: `showSources`(기본 true: 기사 하단 '출처: ...' 표시), `showPosters`(기본 false: 영화·음악 포스터/앨범 커버 숨김). 애드센스 승인 전에는 출처 표시 true, 포스터 숨김(false)을 유지한다. 승인되면 사용자 결정에 따라 showPosters를 true로, 필요하면 showSources를 조정하고 빌드·푸시한다.
- 영화·음악 문화 기사에는 계속 포스터/앨범 커버 항목을 images 맨 앞에 데이터로 넣는다: `{file:'poster_작품명.jpg', caption:'영화 ‘작품’ 공식 포스터. © 배급사', poster:true}`. showPosters=false면 build.mjs와 og_render가 자동으로 건너뛰고 첫 자유 이용 사진을 쓰므로, 자유 이용 사진도 함께 반드시 넣는다. (방송 드라마·도서 기사는 해당 없음)
- 포스터 구하기: imageSearch.search('작품명 공식 포스터', {size:'large'}) 결과 원본을 받아 폭 600px JPEG로 변환해 img/ 또는 queue/img/ 에 저장. 같은 작품 포스터는 재사용(poster_pandora.jpg, poster_lalaland.jpg 이미 있음).
- 모든 기사에 sources 필드를 채운다(showSources=true인 동안 화면에 표시됨). 사진 캡션의 작가·라이선스 표기는 항상 유지한다.
