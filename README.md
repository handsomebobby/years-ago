# 그해 오늘

5년 전, 10년 전 오늘의 뉴스를 다시 읽는 정적 블로그. GitHub Pages로 운영합니다.

## 새 날짜 추가
1. `src/content.json`의 `dates`와 `articles`에 새 날짜(예: 2021-12-11, 2016-12-11) 기사 6편씩 추가
2. 사진은 `img/`에 넣고 캡션에 출처·라이선스 표기
3. `node build.mjs` 실행 후 커밋·푸시하면 자동 배포

## 도메인 연결
`src/site.config.json`의 `domain`에 도메인을 넣고 `node build.mjs` (CNAME 파일이 생성됩니다).
