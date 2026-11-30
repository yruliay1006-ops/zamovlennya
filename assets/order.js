/* Сторінка замовлення: читає window.ORDER з data.js, показує деталь з #номер */
(function () {
  'use strict';
  var O = window.ORDER, app = document.getElementById('app');
  if (!O) { app.innerHTML = '<div class="empty">Дані замовлення не знайдено.</div>'; return; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  document.title = O.product + ' — ' + O.order;
  var AR = O.imgAspect ? ' style="aspect-ratio:' + O.imgAspect + '"' : '';

  function sht(v) { return v + ' шт.'; }

  function render() {
    var m = (location.hash || '').match(/(\d+)(?:-(\d+))?/), p = null;
    var n = m ? parseInt(m[1], 10) : NaN, k = m && m[2] ? parseInt(m[2], 10) : 0;
    O.parts.forEach(function (x) { if (x.n === n) p = x; });
    var h = '<header><div class="order">' + esc(O.order) + '</div><h1>' + esc(O.product) + ' <span class="q">' + sht(O.qty || 1) + '</span></h1>' +
      (O.size ? '<div class="size">Габарит: ' + esc(O.size) + ' мм</div>' : '') + '</header>';
    function card(p, k) {
      return '<div class="card"><div class="part-head"><div class="num">' + p.n + '</div><div><h2>' + esc(p.name) + ' <span class="q">' + sht(p.qty || 1) + '</span></h2>' +
        '<div class="mat">' + esc(p.mat) + '</div></div></div><dl class="props">' +
        '<dt>Розмір</dt><dd>' + esc(p.dims) + ' мм</dd>' +
        '<dt>У виробі</dt><dd>' + sht(p.qty || 1) + '</dd>' +
        '<dt>Виробів</dt><dd>' + sht(O.qty || 1) + '</dd>' +
        '<dt>Усього</dt><dd>' + sht((p.qty || 1) * (O.qty || 1)) + '</dd>' +
        (k ? '<dt>Ця деталь</dt><dd class="hl">' + k + '/' + sht((p.qty || 1) * (O.qty || 1)) + '</dd>' : '') +
        (p.edge ? '<dt>Кромка</dt><dd>' + esc(p.edge) + '</dd>' : '') +
        '<dt>Де у виробі</dt><dd>' + esc(p.pos) + '</dd></dl>' +
        (p.img ? '<img class="pic"' + AR + ' src="' + esc(p.img) + '" alt="Розташування деталі у виробі" loading="lazy">' : '') + '</div>';
    }
    if (p) {
      h += card(p, k);
    } else if (O.overview) {
      h += '<div class="card"><img class="pic top"' + AR + ' src="' + esc(O.overview) + '" alt="Виріб"></div>';
    }
    if (O.mode === 'product' && !p) {
      // QR на весь виріб: одразу всі деталі з картинками
      var tot = 0;
      O.parts.forEach(function (x) { tot += (x.qty || 1) * (O.qty || 1); });
      h += '<div class="sec">Деталі виробу: ' + O.parts.length + ' позицій, ' + sht(tot) + ' на всі вироби</div>';
      O.parts.forEach(function (x) { h += card(x, 0); });
      h += '<footer>' + esc(O.date || '') + '</footer>';
      app.innerHTML = h;
      return;
    }
    h += '<div class="sec">Усі деталі виробу (' + O.parts.length + ')</div><div class="card list">';
    O.parts.forEach(function (x) {
      h += '<a href="#' + x.n + '"' + (p && x.n === p.n ? ' class="on"' : '') + '><span class="n">' + x.n + '</span>' +
        '<span class="t"><b>' + esc(x.name) + ' ' + sht(x.qty || 1) + '</b><span>' + esc(x.mat) + ' · ' + esc(x.dims) + '</span></span>' +
        (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy">' : '') + '</a>';
    });
    h += '</div><footer>' + esc(O.date || '') + '</footer>';
    app.innerHTML = h;
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', render);
  render();
})();
