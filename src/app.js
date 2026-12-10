(function () {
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
    var tail = '-' + pad(M) + '-' + pad(DD);
    var older = (Y - 10) + tail, newer = (Y - 5) + tail;
    var exact = !!(D.dates[older] && D.dates[newer]);
    var todayLabel = Y + '년 ' + M + '월 ' + DD + '일 ' + WD[new Date(Date.UTC(Y, M - 1, DD)).getUTCDay()] + '요일';
    if (!exact) {
      var keys = Object.keys(D.dates).sort().reverse(), found = null;
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i], o = (parseInt(k.slice(0, 4), 10) - 5) + k.slice(4);
        if (D.dates[o]) { found = [o, k]; break; }
      }
      if (!found) { root.innerHTML = '<p class="banner">아직 준비된 기사가 없습니다.</p>'; return; }
      older = found[0]; newer = found[1];
    }
    var yo = older.slice(0, 4), yn = newer.slice(0, 4);
    var lo = exact ? (Y - parseInt(yo, 10)) + '년 전' : yo + '년';
    var ln = exact ? (Y - parseInt(yn, 10)) + '년 전' : yn + '년';
    function art(date, cat) { return D.articles.filter(function (a) { return a.date === date && a.cat === cat; })[0]; }
    function url(a) { return a.date + '/' + a.slug + '/'; }
    var ho = art(older, D.dates[older].hero), hn = art(newer, D.dates[newer].hero);
    var html = '';
    if (!exact) {
      html += '<div class="banner">오늘(' + esc(todayLabel) + ')의 기사는 아직 준비 중입니다. 대신 ' + esc(label(newer).replace(/^\d+년 /, '')) + '의 기록을 보여드립니다.</div>';
    }
    html += '<div class="pos"><a class="side l" href="' + url(ho) + '" style="background-image:url(\'img/' + esc(ho.image) + '\')"></a>' +
      '<a class="side r" href="' + url(hn) + '" style="background-image:url(\'img/' + esc(hn.image) + '\')"></a>' +
      '<div class="plb" style="left:14px">' + lo + ' · ' + yo + '</div><div class="plb" style="right:14px">' + ln + ' · ' + yn + '</div>' +
      '<div class="big">' + pad(M) + '.' + pad(DD) + '</div>' +
      '<div class="dd">' + esc(exact ? todayLabel : label(newer).replace(/^\d+년 /, '')) + '</div>' +
      '<div class="hl" style="left:16px"><span class="tg">' + ho.cat + '</span><br>' + esc(ho.title) + '</div>' +
      '<div class="hl" style="right:16px;text-align:right"><span class="tg">' + hn.cat + '</span><br>' + esc(hn.title) + '</div></div>' +
      '<div class="hlm"><div>' + esc(ho.title) + '</div><div>' + esc(hn.title) + '</div></div>' +
      '<div class="pcr">왼쪽: ' + esc(ho.caption) + '<br>오른쪽: ' + esc(hn.caption) + '</div>';
    html += '<div class="sec">그날의 숫자</div><div class="tri">';
    [[older, lo, yo], [newer, ln, yn]].forEach(function (x) {
      var m = D.dates[x[0]];
      html += '<div><div class="yr">' + x[1] + ' · ' + esc(x[0].replace(/-/g, '.')) + '</div>' +
        m.stats.map(function (s, i) { return '<div class="lb">' + esc(s[0]) + '</div><div class="nm' + (i ? ' sm' : '') + '">' + esc(s[1]) + '</div>'; }).join('') +
        '<div class="hh ser">' + esc(m.headline) + '</div></div>';
    });
    html += '</div>';
    if (D.ads && D.ads.slotHome) html += '<div class="adslot"><div class="adlb">광고</div><ins class="adsbygoogle" style="display:block" data-ad-client="' + esc(D.ads.client) + '" data-ad-slot="' + esc(D.ads.slotHome) + '" data-ad-format="auto" data-full-width-responsive="true"></ins></div>';
    html += '<div class="sec">카테고리별 기사</div>';
    [[older, lo, yo, 'a'], [newer, ln, yn, 'b']].forEach(function (x, idx) {
      var list = D.cats.map(function (c) { return art(x[0], c[0]); }).filter(Boolean);
      html += '<section class="rl ' + x[3] + '"><h5>' + x[1] + ' <em>' + x[2] + '</em><span class="nv"><button type="button" data-d="-1" aria-label="이전">‹</button><button type="button" data-d="1" aria-label="다음">›</button></span></h5><div class="sc">' +
        list.map(function (a) {
          return '<a class="cd" href="' + url(a) + '"><img' + '' + ' src="img/' + esc(a.image) + '" alt="' + esc(a.cat) + ' 기사 사진" loading="lazy"><div class="t"><span class="tg">' + a.cat + '</span> ' + esc(a.title) + '</div></a>';
        }).join('') + '</div></section>';
    });
    root.innerHTML = html;
    if (D.ads && D.ads.slotHome) { try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {} }
    root.querySelectorAll('.nv button').forEach(function (b) {
      b.addEventListener('click', function () {
        var sc = b.closest('.rl').querySelector('.sc');
        sc.scrollBy({ left: parseInt(b.dataset.d, 10) * 440 });
      });
    });
  }).catch(function () {
    root.innerHTML = '<p class="banner">기사를 불러오지 못했습니다. <a href="archive/">전체 기사 보기</a></p>';
  });
})();

