/* Аркуш «Деталі виробу» для друку в PDF (резервна копія без інтернету).
   mode "product" (макрос «Штрихкод на виріб»): один QR на виріб у шапці, у картках деталей QR немає. */
(function () {
  'use strict';
  var O = window.ORDER, box = document.getElementById('doc');
  // kind "assembly" (макрос «QR на Сборку»): позиції = вироби збірки
  var ASM = !!(O && O.kind === 'assembly');
  var L = ASM ? { inP: 'У збірці', prods: 'Збірок', one: 'Цей виріб', where: 'Де у збірці', alt: 'Розташування виробу у збірці', sec: 'Вироби збірки: ', all: 'Усі вироби збірки', col: 'Виріб', sum: 'Усього виробів', cnt: 'Виробів: ' }
             : { inP: 'У виробі', prods: 'Виробів', one: 'Ця деталь', where: 'Де у виробі', alt: 'Розташування деталі у виробі', sec: 'Деталі виробу: ', all: 'Усі деталі виробу', col: 'Деталь', sum: 'Усього деталей', cnt: 'Деталей: ' };
  if (!O) { box.textContent = 'Дані замовлення не знайдено.'; return; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function sht(v) { return v + ' шт.'; }
  var pq = O.qty || 1, total = 0, prod = O.mode === 'product';
  document.title = 'Деталі — ' + O.product + ' (' + O.order + ')';

  var h = '<div class="head"><div class="ht"><div class="order">' + esc(O.order) + '</div><h1>' + esc(O.product) +
    '<span class="q">' + sht(pq) + '</span></h1></div><div class="meta">' +
    (O.size ? 'Габарит: ' + esc(O.size) + ' мм<br>' : '') + 'Позицій: ' + O.parts.length + '<br>' + esc(O.date || '') + '</div>' +
    (prod && O.url ? '<div class="hqr">' + QR.svg(O.url) + '</div>' : '') + '</div>';
  if (O.overview) h += '<img class="over" src="' + esc(O.overview) + '" alt="">';
  h += '<table><thead><tr><th class="n">№</th><th>' + L.col + '</th><th>Матеріал</th><th>Розмір, мм</th><th class="r">' + L.inP + '</th><th class="r">Усього</th></tr></thead><tbody>';
  O.parts.forEach(function (x) {
    var q = x.qty || 1; total += q * pq;
    h += '<tr><td class="n">' + x.n + '</td><td>' + esc(x.name) + '</td><td>' + esc(x.mat) + '</td><td>' + esc(x.dims) +
      '</td><td class="r">' + sht(q) + '</td><td class="r">' + sht(q * pq) + '</td></tr>';
  });
  h += '<tr class="sum"><td></td><td colspan="4">' + L.sum + (ASM ? '' : ' на всі вироби (' + sht(pq) + ')') + '</td><td class="r">' + sht(total) + '</td></tr></tbody></table>';

  h += '<div class="brk"></div>';
  O.parts.forEach(function (x) {
    var q = x.qty || 1;
    h += '<div class="part"><div class="lt"><div class="ph"><div class="num">' + x.n + '</div><div class="t"><h2>' + esc(x.name) +
      '<span class="q">' + sht(q) + '</span></h2><div class="mat">' + esc(x.mat) + '</div></div></div>' +
      '<dl><dt>Розмір</dt><dd>' + esc(x.dims) + ' мм</dd>' +
      '<dt>' + L.inP + '</dt><dd>' + sht(q) + '</dd><dt>' + L.prods + '</dt><dd>' + sht(pq) + '</dd>' +
      '<dt>Усього</dt><dd>' + sht(q * pq) + '</dd>' +
      (x.edge ? '<dt>Кромка</dt><dd>' + esc(x.edge) + '</dd>' : '') +
      '<dt>' + L.where + '</dt><dd>' + esc(x.pos) + '</dd></dl>' +
      (!prod && O.url ? '<div class="qr">' + QR.svg(O.url + '#' + x.n) + '</div>' : '') + '</div>' +
      (x.img ? '<img class="pic" src="' + esc(x.img) + '" alt="">' : '') + '</div>';
  });
  h += '<div class="foot">' + (prod ? (O.kind === 'assembly' ? 'Сторінка збірки онлайн: ' : 'Сторінка виробу онлайн: ') : 'Сторінки деталей онлайн: ') + esc(O.url || '') + '</div>';
  box.innerHTML = h;
})();
