/* Сторінка замовлення: читає window.ORDER з data.js, показує деталь з #номер */
(function () {
  'use strict';
  var O = window.ORDER, app = document.getElementById('app');
  if (!O) { app.innerHTML = '<div class="empty">Дані замовлення не знайдено.</div>'; return; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  document.title = O.product + ' — ' + O.order;
  var AR = O.imgAspect ? ' style="aspect-ratio:' + O.imgAspect + '"' : '';

  function qtyText(p) {
    var q = p.qty || 1, pq = O.qty || 1;
    return q + ' шт у виробі' + (pq > 1 ? ' × ' + pq + ' виробів = ' + (q * pq) + ' шт' : '');
  }

  function render() {
    var n = parseInt((location.hash || '').replace(/[^0-9]/g, ''), 10), p = null;
    O.parts.forEach(function (x) { if (x.n === n) p = x; });
    var h = '<header><div class="order">' + esc(O.order) + '</div><h1>' + esc(O.product) + ' <span class="q">' + (O.qty || 1) + ' шт</span></h1>' +
      (O.size ? '<div class="size">Габарит: ' + esc(O.size) + ' мм</div>' : '') + '</header>';
    if (p) {
      h += '<div class="card"><div class="part-head"><div class="num">' + p.n + '</div><div><h2>' + esc(p.name) + ' <span class="q">' + (p.qty || 1) + ' шт</span></h2>' +
        '<div class="mat">' + esc(p.mat) + '</div></div></div><dl class="props">' +
        '<dt>Розмір</dt><dd>' + esc(p.dims) + ' мм</dd>' +
        '<dt>Кількість</dt><dd>' + qtyText(p) + '</dd>' +
        (p.edge ? '<dt>Кромка</dt><dd>' + esc(p.edge) + '</dd>' : '') +
        '<dt>Де у виробі</dt><dd>' + esc(p.pos) + '</dd></dl>' +
        (p.img ? '<img class="pic"' + AR + ' src="' + esc(p.img) + '" alt="Розташування деталі у виробі">' : '') + '</div>';
    } else if (O.overview) {
      h += '<div class="card"><img class="pic top"' + AR + ' src="' + esc(O.overview) + '" alt="Виріб"></div>';
    }
    h += '<div class="sec">Усі деталі виробу (' + O.parts.length + ')</div><div class="card list">';
    O.parts.forEach(function (x) {
      h += '<a href="#' + x.n + '"' + (p && x.n === p.n ? ' class="on"' : '') + '><span class="n">' + x.n + '</span>' +
        '<span class="t"><b>' + esc(x.name) + ' (' + (x.qty || 1) + ' шт)</b><span>' + esc(x.mat) + ' · ' + esc(x.dims) + '</span></span>' +
        (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy">' : '') + '</a>';
    });
    h += '</div><footer>' + esc(O.date || '') + '</footer>';
    app.innerHTML = h;
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', render);
  render();
})();
