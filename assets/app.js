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
    if (!exact) {
      var keys = Object.keys(D.dates).sort().reverse();
      if (!keys.length) { root.innerHTML = '<p class="banner">아직 준비된 기사가 없습니다.</p>'; return; }
      date = keys[0];
    }
    var yr = date.slice(0, 4);
    var lb = (Y - parseInt(yr, 10)) + '년 전';
    function art(cat) { return D.articles.filter(function (a) { return a.date === date && a.cat === cat; })[0]; }
    function url(a) { return a.date + '/' + a.slug + '/'; }
    var m = D.dates[date], hd = art(m.hero);
    var html = '';
    if (!exact) {
      html += '<div class="banner">오늘(' + esc(todayLabel) + ')의 10년 전 기사는 아직 준비 중입니다. 대신 ' + esc(label(date)) + '의 기록을 보여드립니다.</div>';
    }
    html += '<div class="pos one"><a class="side" href="' + url(hd) + '" style="background-image:url(\'img/' + esc(hd.image) + '\')"></a>' +
      '<div class="plb" style="left:14px">' + lb + ' · ' + yr + '</div>' +
      '<div class="big">' + date.slice(5).replace('-', '.') + '</div>' +
      '<div class="dd">' + esc(label(date).replace(/^\d+년 /, '')) + '</div>' +
      '<div class="hl" style="left:16px"><span class="tg">' + hd.cat + '</span><br>' + esc(hd.title) + '</div></div>' +
      '<div class="hlm"><div>' + esc(hd.title) + '</div></div>' +
      '<div class="pcr">' + esc(hd.caption) + '</div>';
    html += '<div class="sec">그날의 숫자</div><div class="tri one"><div><div class="yr">' + lb + ' · ' + esc(date.replace(/-/g, '.')) + '</div><div class="stg">' +
      m.stats.map(function (s) { return '<div><div class="lb">' + esc(s[0]) + '</div><div class="nm">' + esc(s[1]) + '</div></div>'; }).join('') +
      '</div><div class="hh ser">' + esc(m.headline) + '</div></div></div>';
    if (D.ads && D.ads.slotHome) html += '<div class="adslot"><div class="adlb">광고</div><ins class="adsbygoogle" style="display:block" data-ad-client="' + esc(D.ads.client) + '" data-ad-slot="' + esc(D.ads.slotHome) + '" data-ad-format="auto" data-full-width-responsive="true"></ins></div>';
    html += '<div class="sec">카테고리별 기사</div><section class="rl one b"><div class="sc">' +
      D.cats.map(function (c) { return art(c[0]); }).filter(Boolean).map(function (a) {
        return '<a class="cd" href="' + url(a) + '"><span class="ph"><img src="img/' + esc(a.image) + '" alt="' + esc(a.cat) + ' 기사 사진" loading="lazy"><span class="dt"><b>' + (Y - parseInt(a.date.slice(0, 4), 10)) + '년 전</b>' + a.date.replace(/-/g, '.') + '</span></span><div class="t"><span class="tg">' + a.cat + '</span> ' + esc(a.title) + '</div></a>';
      }).join('') + '</div></section>';
    root.innerHTML = html;
    if (D.ads && D.ads.slotHome) { try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {} }
  }).catch(function () {
    root.innerHTML = '<p class="banner">기사를 불러오지 못했습니다. <a href="archive/">전체 기사 보기</a></p>';
  });
})();