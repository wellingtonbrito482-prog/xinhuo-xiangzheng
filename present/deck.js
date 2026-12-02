/* 《薪火·湘征》答辩演示：经典脚本，双击 file:// 可直接运行 */
(function () {
  'use strict';
  var stage = document.getElementById('stage');
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var bar = document.querySelector('#bar i');
  var pageno = document.getElementById('pageno');
  var overlay = document.getElementById('overlay');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cur = -1;

  /* ---------- 舞台缩放 ---------- */
  function fit() {
    var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.transform = 'scale(' + s + ')';
  }
  window.addEventListener('resize', fit); fit();

  /* ---------- 翻页 ---------- */
  var hooks = {};
  function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (i === cur) return;
    if (cur >= 0) { slides[cur].classList.remove('active'); var off = hooks[cur] && hooks[cur].leave; if (off) off(); }
    cur = i;
    var sl = slides[cur];
    sl.classList.add('active');
    stage.classList.toggle('night-ui', sl.classList.contains('night'));
    bar.style.width = ((cur + 1) / slides.length * 100) + '%';
    pageno.textContent = (cur + 1) + ' / ' + slides.length;
    if (history.replaceState) history.replaceState(null, '', '#' + (cur + 1));
    var on = hooks[cur] && hooks[cur].enter; if (on) on();
  }
  function next() { go(cur + 1); }
  function prev() { go(cur - 1); }
  function fullscreen() {
    if (!document.fullscreenElement) { (document.documentElement.requestFullscreen || function () {}).call(document.documentElement); }
    else if (document.exitFullscreen) document.exitFullscreen();
  }
  document.addEventListener('keydown', function (e) {
    if (overlay.classList.contains('on')) { if (e.key === 'Escape') closeOverlay(); return; }
    var k = e.key;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].indexOf(k) > -1) {
      if ((k === ' ' || k === 'Enter') && document.activeElement && /BUTTON|A/.test(document.activeElement.tagName)) return;
      e.preventDefault(); next();
    } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].indexOf(k) > -1) { e.preventDefault(); prev(); }
    else if (k === 'Home') go(0);
    else if (k === 'End') go(slides.length - 1);
    else if (k === 'f' || k === 'F') fullscreen();
  });
  document.getElementById('next').onclick = next;
  document.getElementById('prev').onclick = prev;
  document.getElementById('fs').onclick = fullscreen;
  // 触屏滑动
  var tx = null;
  stage.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 60 && !e.target.closest('.wipe')) { if (dx < 0) next(); else prev(); }
  });
  // 点 iframe 之外的地方，把键盘焦点拿回幻灯片
  stage.addEventListener('mousedown', function (e) {
    if (!e.target.closest('iframe,button,a,.wipe') && document.activeElement && document.activeElement.tagName === 'IFRAME') document.activeElement.blur();
  });
  var hint = document.getElementById('hint');
  setTimeout(function () { hint.style.opacity = 0; }, 4000);

  /* ---------- 火星粒子 ---------- */
  function Sparks(canvas) {
    var ctx = canvas.getContext('2d'), ps = [], run = false, raf;
    canvas.width = 1920; canvas.height = 1080;
    function spawn() {
      return { x: 300 + Math.random() * 1320, y: 1100 + Math.random() * 60, vx: (Math.random() - .5) * .6, vy: -(0.6 + Math.random() * 1.6),
        r: 1 + Math.random() * 2.6, life: 0, max: 260 + Math.random() * 380, h: Math.random() };
    }
    for (var i = 0; i < 140; i++) { var p = spawn(); p.y = Math.random() * 1080; p.life = Math.random() * p.max; ps.push(p); }
    function tick() {
      ctx.clearRect(0, 0, 1920, 1080);
      ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i]; p.life++; p.x += p.vx + Math.sin((p.life + i) / 40) * .35; p.y += p.vy;
        if (p.life > p.max || p.y < -20) { ps[i] = spawn(); continue; }
        var a = Math.sin(Math.PI * p.life / p.max);
        ctx.fillStyle = p.h > .7 ? 'rgba(240,138,75,' + a + ')' : 'rgba(226,87,43,' + a * .9 + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'rgba(226,87,43,' + a * .12 + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 5, 0, 6.283); ctx.fill();
      }
      if (run) raf = requestAnimationFrame(tick);
    }
    return { start: function () { if (reduced) { tick(); return; } if (!run) { run = true; tick(); } }, stop: function () { run = false; cancelAnimationFrame(raf); } };
  }

  /* ---------- 打字 ---------- */
  function typer(el, text, speed, done) {
    var i = 0, t; el.innerHTML = '';
    var span = document.createElement('span'), caret = document.createElement('i');
    caret.className = 'caret'; el.appendChild(span); el.appendChild(caret);
    if (reduced) { span.textContent = text; if (done) done(); return function () {}; }
    function step() { i++; span.textContent = text.slice(0, i); if (i < text.length) t = setTimeout(step, speed); else if (done) done(); }
    t = setTimeout(step, 600);
    return function () { clearTimeout(t); };
  }

  /* 1 封面 */
  var sp1 = Sparks(document.getElementById('sparks')), stopType1;
  hooks[0] = { enter: function () { sp1.start(); stopType1 = typer(document.getElementById('coverCode'), '青春.接过(薪火);', 160); },
    leave: function () { sp1.stop(); if (stopType1) stopType1(); } };

  /* 2 地图 */
  var chart, mapTimer, hnNames = [];
  var ST = [
    { name: '汝城', c: [113.35, 25.55] }, { name: '湘江', c: [110.95, 25.92] },
    { name: '通道', c: [109.62, 26.32] }, { name: '桑植', c: [110.23, 29.46] }
  ];
  var MAIN = [[116.03, 25.89], [113.35, 25.55], [110.95, 25.92], [109.62, 26.32], [109.2, 26.23]];
  var BRANCH = [[110.23, 29.46], [110.59, 27.91], [109.17, 27.36]];
  function lineSeg(path, upto) { var out = []; for (var i = 0; i < upto && i < path.length - 1; i++) out.push({ coords: [path[i], path[i + 1]] }); return out; }
  function mapOption(step) {
    var mainSteps = Math.min(step + 1, 4), br = step >= 3;
    var lines = lineSeg(MAIN, mainSteps).concat(br ? lineSeg(BRANCH, 2) : []);
    return {
      animationDurationUpdate: 900,
      geo: { map: 'xh', roam: false, center: [111.5, 27.5], zoom: 1.75, silent: true,
        itemStyle: { areaColor: '#F1EADD', borderColor: '#DCCFB8', borderWidth: 1 },
        regions: hnNames.map(function (n) { return { name: n, itemStyle: { areaColor: '#E2D1B3', borderColor: '#BCA683' } }; }), label: { show: false } },
      series: [
        { type: 'lines', coordinateSystem: 'geo', zlevel: 2, polyline: false, data: lines,
          lineStyle: { color: '#C93F1C', width: 5, opacity: .9, curveness: .15 },
          effect: { show: !reduced, period: 3, trailLength: .35, symbol: 'circle', symbolSize: 10, color: '#F08A4B' } },
        { type: 'effectScatter', coordinateSystem: 'geo', zlevel: 3, rippleEffect: { scale: 4, brushType: 'stroke' },
          data: ST.slice(0, step + 1).map(function (s) { return { name: s.name, value: s.c }; }),
          symbolSize: 18, itemStyle: { color: '#B3261E' },
          label: { show: true, formatter: '{b}', position: 'right', fontSize: 30, fontWeight: 900, color: '#1F1A17', fontFamily: 'XHPresent, serif', distance: 12 } }
      ]
    };
  }
  function highlight(step) {
    var sts = document.querySelectorAll('.st');
    for (var i = 0; i < sts.length; i++) sts[i].classList.toggle('on', i === step);
  }
  hooks[1] = {
    enter: function () {
      if (!window.echarts) return;
      if (!chart) {
        var d = window.__XH_DATA || {};
        var hn = d.hunan, nb = d.neighbors;
        var geo = { type: 'FeatureCollection', features: (nb ? nb.features : []).concat(hn ? hn.features : []) };
        hnNames = hn ? hn.features.map(function (f) { return f.properties.name; }) : [];
        echarts.registerMap('xh', geo);
        chart = echarts.init(document.getElementById('map'), null, { renderer: 'canvas' });
      }
      var step = 0; chart.setOption(mapOption(0), true); highlight(0);
      clearInterval(mapTimer);
      mapTimer = setInterval(function () { step++; if (step > 3) { clearInterval(mapTimer); return; } chart.setOption(mapOption(step)); highlight(step); }, reduced ? 50 : 1600);
    },
    leave: function () { clearInterval(mapTimer); }
  };

  /* 3 擦除对比 */
  var wipe = document.getElementById('wipe'), wipeRaf;
  function setX(p) { wipe.style.setProperty('--x', Math.max(0, Math.min(100, p)) + '%'); }
  function dragTo(e) { var r = wipe.getBoundingClientRect(); setX((e.clientX - r.left) / r.width * 100); }
  wipe.addEventListener('pointerdown', function (e) { cancelAnimationFrame(wipeRaf); wipe.setPointerCapture(e.pointerId); dragTo(e); wipe.onpointermove = dragTo; });
  wipe.addEventListener('pointerup', function () { wipe.onpointermove = null; });
  wipe.addEventListener('keydown', function (e) {
    var v = parseFloat(wipe.style.getPropertyValue('--x')) || 0;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.stopPropagation(); e.preventDefault(); setX(v + (e.key === 'ArrowRight' ? 5 : -5)); }
  });
  hooks[2] = {
    enter: function () {
      setX(100); if (reduced) { setX(55); return; }
      var t0 = null;
      function anim(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0 - 900) / 2200); if (k < 0) k = 0;
        var e = 1 - Math.pow(1 - k, 3); setX(100 - e * 45); if (k < 1) wipeRaf = requestAnimationFrame(anim); }
      wipeRaf = requestAnimationFrame(anim);
    },
    leave: function () { cancelAnimationFrame(wipeRaf); }
  };

  /* 4 结构树：路径长度 */
  var paths = document.querySelectorAll('#tree path');
  for (var pi = 0; pi < paths.length; pi++) {
    var L = paths[pi].getTotalLength ? paths[pi].getTotalLength() : 600;
    paths[pi].style.setProperty('--len', Math.ceil(L) + 1);
    paths[pi].style.transitionDelay = (300 + pi * 120) + 'ms';
  }

  /* 5 现场演示：进入时才载入 */
  hooks[4] = { enter: function () {
    var f = slides[4].querySelector('iframe');
    if (f.getAttribute('data-loaded')) return;
    f.setAttribute('data-loaded', '1');
    if (window.XH_LOAD) { window.XH_LOAD(f, f.getAttribute('data-page')); return; }
    f.onload = function () { var ph = slides[4].querySelector('.ph'); if (ph) ph.style.display = 'none'; };
    f.setAttribute('src', f.getAttribute('data-src'));
  } };

  /* 6 岔路口 */
  var choices = slides[5].querySelectorAll('.choice'), verdict = document.getElementById('verdict');
  for (var ci = 0; ci < choices.length; ci++) {
    choices[ci].addEventListener('click', function () {
      for (var j = 0; j < choices.length; j++) { choices[j].classList.add('open'); choices[j].classList.remove('picked'); }
      this.classList.add('picked');
      setTimeout(function () { verdict.classList.add('on'); }, 900);
    });
  }
  hooks[5] = { leave: function () {
    for (var j = 0; j < choices.length; j++) choices[j].classList.remove('open', 'picked');
    verdict.classList.remove('on');
  } };

  /* 7 详情页浮层 */
  var ovFrame = overlay.querySelector('iframe');
  var cards = slides[6].querySelectorAll('.card');
  function openPage(pg) { if (window.XH_LOAD) window.XH_LOAD(ovFrame, pg); else ovFrame.src = pg; overlay.classList.add('on'); }
  for (var k = 0; k < cards.length; k++) cards[k].addEventListener('click', function () { openPage(this.getAttribute('data-page')); });
  var openSite = document.getElementById('openSite');
  if (openSite) openSite.onclick = function () { openPage('index'); };
  function closeOverlay() { overlay.classList.remove('on'); ovFrame.removeAttribute('srcdoc'); ovFrame.src = 'about:blank'; }
  document.getElementById('closeOv').onclick = closeOverlay;

  /* 8 电报 */
  var ANSWER = '1934年12月，中央红军到达湖南通道。国民党军已在湘西布下五六倍于红军的重兵，等着红军北上。12月12日中共中央负责人在通道召开紧急会议，毛泽东主张放弃北上湘西、转向敌人力量薄弱的贵州，得到多数与会者赞同，红军随即西进贵州。12月18日的黎平会议正式确定了这一战略转变。';
  var stamp = document.getElementById('stamp'), stopType8;
  hooks[7] = {
    enter: function () { stamp.classList.remove('on'); stopType8 = typer(document.getElementById('tgA'), ANSWER, 55, function () { setTimeout(function () { stamp.classList.add('on'); }, 300); }); },
    leave: function () { if (stopType8) stopType8(); stamp.classList.remove('on'); }
  };

  /* 10 数字滚动 */
  hooks[9] = { enter: function () {
    var bs = slides[9].querySelectorAll('[data-n]');
    for (var i = 0; i < bs.length; i++) (function (b, d) {
      var n = +b.getAttribute('data-n'); b.textContent = reduced ? n : 0; if (reduced) return;
      var t0 = null;
      function a(t) { if (!t0) t0 = t; var k = Math.min(1, Math.max(0, (t - t0 - d) / 1200)); b.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(a); }
      requestAnimationFrame(a);
    })(bs[i], 400 + i * 140);
  } };

  /* 13 结语：粒子 + 二维码 */
  var sp2 = Sparks(document.getElementById('sparks2'));
  try {
    var qr = qrcode(0, 'M'); qr.addData('https://wellingtonbrito482-prog.github.io/xinhuo-xiangzheng/'); qr.make();
    document.getElementById('qr').innerHTML = qr.createSvgTag({ cellSize: 8, margin: 0, scalable: true });
  } catch (e) { /* 没有二维码库时忽略 */ }
  hooks[12] = { enter: function () { sp2.start(); }, leave: function () { sp2.stop(); } };

  var start = parseInt((location.hash || '').slice(1), 10);
  go(isNaN(start) ? 0 : start - 1);
})();
