(function () {
  // 기사 공유 버튼
  document.querySelectorAll('.share').forEach(function (box) {
    var url = box.getAttribute('data-url'), title = box.getAttribute('data-title'), text = box.getAttribute('data-text');
    var msg = box.querySelector('.sm');
    var say = function (t) { msg.textContent = t; clearTimeout(box._t); box._t = setTimeout(function () { msg.textContent = ''; }, 2200); };
    var nat = box.querySelector('.sb-native');
    if (navigator.share) {
      nat.hidden = false;
      nat.addEventListener('click', function () { navigator.share({ title: title, text: text, url: url }).catch(function () {}); });
    }
    box.querySelector('.sb-copy').addEventListener('click', function () {
      var done = function () { say('링크를 복사했습니다'); };
      var fallback = function () {
        var ta = document.createElement('textarea'); ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) { say(url); }
        document.body.removeChild(ta);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback); else fallback();
    });
  });
  var root = document.getElementById('home');
  if (!root) return;
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  function label(date) {
    var p = date.split('-').map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return p[0] + '년 ' + p[1] + '월 ' + p[2] + '일 ' + WD[d.getUTCDay()] + '요일';
  }
  fetch('data/articles.json').then(function (r) { return r.json(); }).then(function (D) {
    var kst = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10).split('-').map(Number);
    var Y = kst[0], M = kst[1], DD = kst[2];
    var date = (Y - 10) + '-' + pad(M) + '-' + pad(DD);
    var exact = !!D.dates[date];
    var todayLabel = Y + '년 ' + M + '월 ' + DD + '일 ' + WD[new Date(Date.UTC(Y, M - 1, DD)).getUTCDay()] + '요일';
    var keys = Object.keys(D.dates).sort().reverse();
    if (!keys.length) { root.innerHTML = '<p class="banner">아직 준비된 기사가 없습니다.</p>'; return; }
    if (!exact) date = keys[0];
    // 시작일(오늘의 10년 전)부터 과거 방향으로만 이어서 보여 준다
    var queue = keys.filter(function (k) { return k <= date; });
    function url(a) { return a.date + '/' + a.slug + '/'; }
    function dayHtml(d, first) {
      var yr = d.slice(0, 4), lb = (Y - parseInt(yr, 10)) + '년 전', m = D.dates[d];
      function art(cat) { return D.articles.filter(function (a) { return a.date === d && a.cat === cat; })[0]; }
      var hd = art(m.hero);
      var h = '<section class="day" data-date="' + d + '">';
      h += '<div class="pos one"><a class="side" href="' + url(hd) + '" style="background-image:url(\'img/' + esc(hd.image) + '\')"></a>' +
        '<div class="plb" style="left:14px">' + lb + ' · ' + yr + '</div>' +
        '<div class="big">' + d.slice(5).replace('-', '.') + '</div>' +
        '<div class="dd">' + esc(label(d).replace(/^\d+년 /, '')) + '</div>' +
        '<div class="hl" style="left:16px"><span class="tg">' + hd.cat + '</span><br>' + esc(hd.title) + '</div></div>' +
        '<div class="hlm"><div>' + esc(hd.title) + '</div></div>' +
        '<div class="pcr">' + esc(hd.caption) + '</div>';
      h += '<div class="sec">그날의 숫자</div><div class="tri one"><div><div class="yr">' + lb + ' · ' + esc(d.replace(/-/g, '.')) + '</div><div class="stg">' +
        m.stats.map(function (s) { return '<div><div class="lb">' + esc(s[0]) + '</div><div class="nm">' + esc(s[1]) + '</div></div>'; }).join('') +
        '</div><div class="hh ser">' + esc(m.headline) + '</div></div></div>';
      if (first && D.ads && D.ads.slotHome) h += '<div class="adslot"><div class="adlb">광고</div><ins class="adsbygoogle" style="display:block" data-ad-client="' + esc(D.ads.client) + '" data-ad-slot="' + esc(D.ads.slotHome) + '" data-ad-format="auto" data-full-width-responsive="true"></ins></div>';
      h += '<div class="sec">카테고리별 기사</div><section class="rl one b"><div class="sc">' +
        D.cats.map(function (c) { return art(c[0]); }).filter(Boolean).map(function (a) {
          return '<a class="cd" href="' + url(a) + '"><span class="ph' + (a.poster ? ' pt' : '') + '"><img src="img/' + esc(a.image) + '" alt="' + esc(a.cat) + ' 기사 사진" loading="lazy"><span class="dt"><b>' + lb + '</b>' + a.date.replace(/-/g, '.') + '</span></span><div class="t"><span class="tg">' + a.cat + '</span> ' + esc(a.title) + '</div></a>';
        }).join('') + '</div></section></section>';
      return h;
    }
    var html = '';
    if (!exact) html += '<div class="banner">오늘(' + esc(todayLabel) + ')의 10년 전 기사는 아직 준비 중입니다. 대신 ' + esc(label(date)) + '의 기록을 보여드립니다.</div>';
    root.innerHTML = html + '<div id="days"></div><div id="more" class="more" aria-live="polite"></div>';
    var days = document.getElementById('days'), more = document.getElementById('more'), shown = 0, busy = false, io = null;
    function finish() {
      if (io) io.disconnect();
      more.innerHTML = '준비된 가장 오래된 기사까지 모두 봤습니다. <a href="archive/">전체 기사 보기</a>';
    }
    function loadNext() {
      if (busy) return; busy = true;
      if (!queue.length) { finish(); busy = false; return; }
      var d = queue.shift();
      days.insertAdjacentHTML('beforeend', dayHtml(d, shown === 0));
      if (shown === 0 && D.ads && D.ads.slotHome) { try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {} }
      shown++;
      if (!queue.length) finish(); else more.textContent = '이전 날짜를 불러오는 중…';
      busy = false;
      // 화면이 아직 덜 찼으면(센티널이 그대로 보이면) 이어서 불러온다
      if (queue.length && 'IntersectionObserver' in window === false) loadNext();
    }
    loadNext();
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) {
          loadNext();
          // 새 블록이 붙은 뒤에도 센티널이 보이면 다시 판단하도록 관찰 재시작
          io.unobserve(more); if (queue.length) io.observe(more);
        }
      }, { rootMargin: '900px 0px' });
      if (queue.length) io.observe(more);
    }
  }).catch(function () {
    root.innerHTML = '<p class="banner">기사를 불러오지 못했습니다. <a href="archive/">전체 기사 보기</a></p>';
  });
})();