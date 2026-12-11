/* Аркуш етикеток А4: назва + матеріал над QR, QR веде на сторінку деталі */
(function () {
  'use strict';
  var O = window.ORDER;
  var PRESETS = {
    'a4-24': { t: '24 шт — 70 × 37 мм (3 × 8)', cols: 3, rows: 8, w: 70, h: 37, top: 0.5, left: 0, gx: 0, gy: 0 },
    'a4-21': { t: '21 шт — 70 × 42,3 мм (3 × 7)', cols: 3, rows: 7, w: 70, h: 42.3, top: 0.4, left: 0, gx: 0, gy: 0 },
    'a4-14': { t: '14 шт — 99,1 × 38,1 мм (2 × 7)', cols: 2, rows: 7, w: 99.1, h: 38.1, top: 15.1, left: 4.7, gx: 2.5, gy: 0 },
    'a4-12': { t: '12 шт — 105 × 48 мм (2 × 6)', cols: 2, rows: 6, w: 105, h: 48, top: 4.5, left: 0, gx: 0, gy: 0 },
    'a4-8': { t: '8 шт — 105 × 74 мм (2 × 4)', cols: 2, rows: 4, w: 105, h: 74, top: 0, left: 0, gx: 0, gy: 0 }
  };
  var FIELDS = [['cols', 'Колонок'], ['rows', 'Рядів'], ['w', 'Ширина, мм'], ['h', 'Висота, мм'],
    ['top', 'Відступ зверху'], ['left', 'Відступ зліва'], ['gx', 'Проміжок по гориз.'], ['gy', 'Проміжок по верт.']];
  var KEY = 'mebli-labels-v1', S;
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  if (!S) { S = JSON.parse(JSON.stringify(PRESETS['a4-24'])); S.preset = 'a4-24'; S.dx = 0; S.dy = 0; S.borders = true; }
  S.start = 1; S.copies = 1;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function save() { try { var c = JSON.parse(JSON.stringify(S)); delete c.start; delete c.copies; localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} }

  function panel() {
    var h = '<h1>' + (O && O.mode === 'product' ? 'QR-етикетки на виріб: ' : 'Етикетки: ') + esc(O ? O.product + ' — ' + O.order : '') + '</h1>';
    h += '<label>Формат наліпок<select id="preset">';
    Object.keys(PRESETS).forEach(function (k) { h += '<option value="' + k + '"' + (S.preset === k ? ' selected' : '') + '>' + PRESETS[k].t + '</option>'; });
    h += '<option value="custom"' + (S.preset === 'custom' ? ' selected' : '') + '>Свій розмір…</option></select></label>';
    FIELDS.forEach(function (f) { h += '<label>' + f[1] + '<input type="number" step="0.1" data-k="' + f[0] + '" value="' + S[f[0]] + '"></label>'; });
    h += '<label>Почати з наліпки №<input type="number" min="1" data-k="start" value="' + S.start + '"></label>';
    h += '<label>Додатково копій<input type="number" min="1" data-k="copies" value="' + S.copies + '"></label>';
    h += '<label>Зсув друку X, мм<input type="number" step="0.1" data-k="dx" value="' + S.dx + '"></label>';
    h += '<label>Зсув друку Y, мм<input type="number" step="0.1" data-k="dy" value="' + S.dy + '"></label>';
    h += '<label class="chk"><input type="checkbox" id="borders"' + (S.borders ? ' checked' : '') + '>Контур наліпок на екрані</label>';
    h += '<button id="print">Друкувати</button>';
    h += '<div class="hint">У вікні друку: масштаб 100% (не «за розміром сторінки»), поля — «Немає». Перший раз надрукуйте на звичайному папері й прикладіть до аркуша наліпок; якщо зсунуто — підправте «Зсув друку».</div>';
    var p = document.getElementById('panel'); p.innerHTML = h;
    p.querySelector('#preset').onchange = function () {
      S.preset = this.value;
      if (PRESETS[this.value]) { var pr = PRESETS[this.value]; FIELDS.forEach(function (f) { S[f[0]] = pr[f[0]]; }); }
      panel(); draw(); save();
    };
    p.querySelectorAll('input[data-k]').forEach(function (inp) {
      inp.oninput = function () {
        var k = this.dataset.k, v = parseFloat(this.value.replace(',', '.'));
        if (isNaN(v)) return;
        S[k] = v;
        if (FIELDS.some(function (f) { return f[0] === k; })) { S.preset = 'custom'; p.querySelector('#preset').value = 'custom'; }
        draw(); save();
      };
    });
    p.querySelector('#borders').onchange = function () { S.borders = this.checked; draw(); save(); };
    p.querySelector('#print').onclick = function () { window.print(); };
  }

  function label(it) {
    if (it.prod) return plabel(it);
    var x = it.p;
    var url = O.url + '#' + x.n + '-' + it.k;   // номер деталі + номер штуки
    var fs = Math.max(2.4, Math.min(4.2, S.h / 11)); // розмір шрифту, мм
    return '<div class="cap" style="font-size:' + fs + 'mm">' + esc(x.name) + ' ' + (x.qty || 1) + ' шт. (' + it.k + '/' + it.t + ' шт.)</div>' +
      '<div class="mat" style="font-size:' + (fs * 0.82) + 'mm">' + esc(x.mat) + '</div>' +
      '<div class="row"><div class="qr">' + QR.svg(url) + '</div><div class="info" style="font-size:' + (fs * 0.72) + 'mm">' +
      '<div class="no" style="font-size:' + (fs * 0.95) + 'mm">№ ' + x.n + ' з ' + O.parts.length + '</div>' +
      '<div class="sm">' + esc(x.dims) + '</div>' +
      '<div class="sm">' + esc(O.product) + ' (' + (O.qty || 1) + ' шт)</div>' +
      '<div class="sm">' + esc(O.order) + '</div></div></div>';
  }

  // наліпка «Штрихкод на виріб»: один QR на весь виріб
  function plabel(it) {
    var fs = Math.max(2.4, Math.min(4.2, S.h / 11)), tot = 0;
    O.parts.forEach(function (x) { tot += x.qty || 1; });
    return '<div class="cap" style="font-size:' + fs + 'mm">' + esc(O.product) + ' (' + it.k + '/' + it.t + ' шт.)</div>' +
      '<div class="mat" style="font-size:' + (fs * 0.82) + 'mm">' + esc(O.order) + '</div>' +
      '<div class="row"><div class="qr">' + QR.svg(O.url) + '</div><div class="info" style="font-size:' + (fs * 0.72) + 'mm">' +
      '<div class="no" style="font-size:' + (fs * 0.95) + 'mm">' + (O.kind === 'assembly' ? 'Виробів: ' : 'Деталей: ') + tot + ' шт.</div>' +
      '<div class="sm">Позицій: ' + O.parts.length + '</div>' +
      (O.size ? '<div class="sm">' + esc(O.size) + ' мм</div>' : '') +
      '<div class="sm">' + esc(O.date || '') + '</div></div></div>';
  }

  function draw() {
    var box = document.getElementById('sheets');
    if (!O) { box.innerHTML = '<p style="text-align:center">Дані замовлення не знайдено.</p>'; return; }
    var items = [];
    for (var i = 1; i < (S.start || 1); i++) items.push(null);
    // наліпка на кожну фізичну деталь: кількість у виробі × кількість виробів × «копій кожної»
    if (O.mode === 'product') {
      // одна наліпка на кожен виріб
      var pt = O.qty || 1;
      for (var pk = 1; pk <= pt; pk++) for (var pc = 0; pc < Math.max(1, S.copies | 0); pc++) items.push({ prod: true, k: pk, t: pt });
    } else O.parts.forEach(function (x) {
      var t = (x.qty || 1) * (O.qty || 1);   // усього таких деталей на всі вироби
      for (var k = 1; k <= t; k++) for (var c = 0; c < Math.max(1, S.copies | 0); c++) items.push({ p: x, k: k, t: t });
    });
    var per = Math.max(1, (S.cols | 0) * (S.rows | 0)), h = '';
    for (var s = 0; s < items.length; s += per) {
      h += '<div class="sheet' + (S.borders ? ' borders' : '') + '">';
      for (var j = 0; j < per && s + j < items.length; j++) {
        var it = items[s + j], c = j % S.cols, r = Math.floor(j / S.cols);
        var lx = S.left + c * (S.w + S.gx) + S.dx, ly = S.top + r * (S.h + S.gy) + S.dy;
        h += '<div class="lab" style="left:' + lx + 'mm;top:' + ly + 'mm;width:' + S.w + 'mm;height:' + S.h + 'mm">' + (it ? label(it) : '') + '</div>';
      }
      h += '</div>';
    }
    box.innerHTML = h;
  }
  panel(); draw();
})();
