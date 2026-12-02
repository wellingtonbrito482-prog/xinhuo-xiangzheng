/* 单文件版加载器：从资源区取库、数据、图片，并把作品页面拼成 srcdoc */
(function () {
  'use strict';
  function R(k) { return document.getElementById('xh-' + k).textContent; }
  ['echarts', 'qrcode', 'hunan', 'neighbors'].forEach(function (k) {
    var s = document.createElement('script'); s.textContent = R(k); document.head.appendChild(s);
  });
  var imgs = JSON.parse(R('imgs'));
  Array.prototype.forEach.call(document.querySelectorAll('img[data-img]'), function (im) {
    var u = imgs[im.getAttribute('data-img')]; if (u) im.src = u;
  });
  var pages = JSON.parse(R('pages')), cache = {};
  function build(name, hash) {
    var html = pages[name].replace(/@@(\w+)@@/g, function (m, k) { return cache[k] || (cache[k] = R(k)); });
    return html.replace('<head>', '<head><script>window.__XH_HASH__=' + JSON.stringify(hash || '') + ';</scr' + 'ipt>');
  }
  window.XH_LOAD = function (frame, name, hash) {
    frame.removeAttribute('src');
    frame.onload = function () {
      var ph = frame.parentNode && frame.parentNode.querySelector('.ph'); if (ph) ph.style.display = 'none';
      if (hash && hash.length > 1) {
        try { var t = frame.contentDocument.getElementById(hash.slice(1)); if (t) setTimeout(function () { t.scrollIntoView(); }, 400); } catch (e) {}
      }
    };
    frame.srcdoc = build(name, hash);
  };
  window.addEventListener('message', function (e) {
    var d = e.data; if (!d || !d.xhGo) return;
    var frames = document.querySelectorAll('iframe');
    for (var i = 0; i < frames.length; i++) if (frames[i].contentWindow === e.source) { window.XH_LOAD(frames[i], d.xhGo, d.hash); return; }
  });
})();
