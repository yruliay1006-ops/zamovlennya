/* Мінімальний генератор QR-коду (байтовий режим, корекція M, версії 1–10).
   QR.svg(text, sizePx) -> рядок SVG;  QR.matrix(text) -> масив рядків 0/1 */
(function (g) {
  'use strict';
  // [усього кодових слів, ec на блок, [[к-сть блоків, data у блоці], ...]]
  var TAB = [null,
    [26, 10, [[1, 16]]], [44, 16, [[1, 28]]], [70, 26, [[1, 44]]],
    [100, 18, [[2, 32]]], [134, 24, [[2, 43]]], [172, 16, [[4, 27]]],
    [196, 18, [[4, 31]]], [242, 22, [[2, 38], [2, 39]]],
    [292, 22, [[3, 36], [2, 37]]], [346, 26, [[4, 43], [1, 44]]]];
  var ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
    [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

  // Поле Галуа GF(256)
  var EXP = new Array(512), LOG = new Array(256);
  (function () { var x = 1; for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
    for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
  function mul(a, b) { return (a && b) ? EXP[LOG[a] + LOG[b]] : 0; }
  function rsGen(n) { var p = [1]; for (var i = 0; i < n; i++) { var q = new Array(p.length + 1).fill(0);
      for (var j = 0; j < p.length; j++) { q[j] ^= p[j]; q[j + 1] ^= mul(p[j], EXP[i]); } p = q; } return p; }
  function rsEc(data, n) { var gen = rsGen(n), r = data.slice().concat(new Array(n).fill(0));
    for (var i = 0; i < data.length; i++) { var c = r[i]; if (c) for (var j = 0; j < gen.length; j++) r[i + j] ^= mul(gen[j], c); }
    return r.slice(data.length); }

  function utf8(s) { return Array.from(unescape(encodeURIComponent(s))).map(function (c) { return c.charCodeAt(0); }); }

  function encode(text) {
    var bytes = utf8(text), ver, cap;
    for (ver = 1; ver <= 10; ver++) {
      cap = 0; TAB[ver][2].forEach(function (gp) { cap += gp[0] * gp[1]; });
      var cc = ver < 10 ? 8 : 16;
      if (4 + cc + 8 * bytes.length <= cap * 8) break;
    }
    if (ver > 10) throw new Error('Текст задовгий для QR');
    var bits = [];
    function put(v, n) { for (var i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); }
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, cap * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    var data = [];
    for (var i = 0; i < bits.length; i += 8) { var b = 0; for (var j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }
    for (var pad = 0; data.length < cap; pad++) data.push(pad % 2 ? 0x11 : 0xEC);
    // блоки + корекція
    var ecn = TAB[ver][1], blocks = [], ecs = [], pos = 0;
    TAB[ver][2].forEach(function (gp) { for (var k = 0; k < gp[0]; k++) { var d = data.slice(pos, pos + gp[1]); pos += gp[1]; blocks.push(d); ecs.push(rsEc(d, ecn)); } });
    var out = [], maxLen = Math.max.apply(null, blocks.map(function (b) { return b.length; }));
    for (i = 0; i < maxLen; i++) blocks.forEach(function (b) { if (i < b.length) out.push(b[i]); });
    for (i = 0; i < ecn; i++) ecs.forEach(function (e) { out.push(e[i]); });
    return { ver: ver, cw: out };
  }

  function build(text) {
    var e = encode(text), ver = e.ver, N = 17 + 4 * ver;
    var m = [], fn = [];
    for (var y = 0; y < N; y++) { m.push(new Array(N).fill(0)); fn.push(new Array(N).fill(false)); }
    function set(x, y, v) { m[y][x] = v ? 1 : 0; fn[y][x] = true; }
    function finder(cx, cy) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= N || y >= N) continue;
        var d = Math.max(Math.abs(dx), Math.abs(dy)); set(x, y, d !== 2 && d !== 4); } }
    finder(3, 3); finder(N - 4, 3); finder(3, N - 4);
    for (var i = 8; i < N - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
    var al = ALIGN[ver];
    for (var a = 0; a < al.length; a++) for (var b = 0; b < al.length; b++) {
      if ((a === 0 && b === 0) || (a === 0 && b === al.length - 1) || (a === al.length - 1 && b === 0)) continue;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++)
        set(al[a] + dx, al[b] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    // резерв під формат/версію
    for (i = 0; i < 9; i++) { fn[8][i] = fn[i][8] = true; }
    for (i = 0; i < 8; i++) { fn[8][N - 1 - i] = fn[N - 1 - i][8] = true; }
    set(8, N - 8, 1); // темний модуль
    if (ver >= 7) {
      var rem = ver; for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      var vb = (ver << 12) | rem;
      for (i = 0; i < 18; i++) { var bit = (vb >>> i) & 1, aa = N - 11 + i % 3, bb = Math.floor(i / 3);
        set(aa, bb, bit); set(bb, aa, bit); }
    }
    // дані
    var bitsArr = []; e.cw.forEach(function (c) { for (var k = 7; k >= 0; k--) bitsArr.push((c >>> k) & 1); });
    var bi = 0;
    for (var right = N - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < N; vert++) for (var j = 0; j < 2; j++) {
        var x = right - j, upward = ((right + 1) & 2) === 0, yy = upward ? N - 1 - vert : vert;
        if (!fn[yy][x]) { m[yy][x] = bi < bitsArr.length ? bitsArr[bi] : 0; bi++; }
      }
    }
    // маска з найменшим штрафом
    var best = null, bestP = 1e9;
    for (var mk = 0; mk < 8; mk++) {
      var t = m.map(function (r) { return r.slice(); });
      applyMask(t, fn, mk, N); drawFormat(t, mk, N);
      var p = penalty(t, N); if (p < bestP) { bestP = p; best = t; }
    }
    return best;
  }
  function maskBit(mk, x, y) {
    switch (mk) {
      case 0: return (x + y) % 2 === 0; case 1: return y % 2 === 0; case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0; case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
      case 5: return (x * y) % 2 + (x * y) % 3 === 0; case 6: return ((x * y) % 2 + (x * y) % 3) % 2 === 0;
      default: return ((x + y) % 2 + (x * y) % 3) % 2 === 0;
    }
  }
  function applyMask(t, fn, mk, N) { for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) if (!fn[y][x] && maskBit(mk, x, y)) t[y][x] ^= 1; }
  function drawFormat(t, mk, N) {
    var d = (0 << 3) | mk, rem = d; // M = 00
    for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    var bits = ((d << 10) | rem) ^ 0x5412;
    function b(i) { return (bits >>> i) & 1; }
    for (i = 0; i <= 5; i++) t[i][8] = b(i);
    t[7][8] = b(6); t[8][8] = b(7); t[8][7] = b(8);
    for (i = 9; i < 15; i++) t[8][14 - i] = b(i);
    for (i = 0; i < 8; i++) t[8][N - 1 - i] = b(i);
    for (i = 8; i < 15; i++) t[N - 15 + i][8] = b(i);
    t[N - 8][8] = 1;
  }
  function penalty(t, N) {
    var p = 0, x, y, run, dark = 0;
    for (y = 0; y < N; y++) { run = 1; for (x = 1; x < N; x++) { if (t[y][x] === t[y][x - 1]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
    for (x = 0; x < N; x++) { run = 1; for (y = 1; y < N; y++) { if (t[y][x] === t[y - 1][x]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
    for (y = 0; y < N - 1; y++) for (x = 0; x < N - 1; x++) { var c = t[y][x]; if (c === t[y][x + 1] && c === t[y + 1][x] && c === t[y + 1][x + 1]) p += 3; }
    var pat1 = '10111010000', pat2 = '00001011101';
    for (y = 0; y < N; y++) { var row = t[y].join(''), col = ''; for (x = 0; x < N; x++) col += t[x][y];
      [row, col].forEach(function (s) { for (var i = 0; i + 11 <= s.length; i++) { var sub = s.substr(i, 11); if (sub === pat1 || sub === pat2) p += 40; } }); }
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) dark += t[y][x];
    p += Math.floor(Math.abs(dark * 20 - N * N * 10) / (N * N)) * 10;
    return p;
  }
  function svg(text, size) {
    var t = build(text), N = t.length, q = 4, W = N + 2 * q, path = '';
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) if (t[y][x]) path += 'M' + (x + q) + ' ' + (y + q) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + W + '"' + (size ? ' width="' + size + '" height="' + size + '"' : '') +
      ' shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="' + path + '" fill="#000"/></svg>';
  }
  g.QR = { matrix: build, svg: svg };
})(typeof window !== 'undefined' ? window : globalThis);
