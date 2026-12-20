/* showcase.js — 组件示例课件（showcase.html）专用的图、演示与封面动画。
 * 主题：岭回归。新课件不会复制这个文件；写自己的图时照着这里的写法放进 figs.js / demos.js / cover-fx.js。
 * URL 参数（导出 PDF 用）：?fit=small|opt|large 预设“选择 λ”一页的演示。 */
(function () {
  var K = window.DeckPlot, C = K.color;
  function $(id) { return document.getElementById(id); }

  /* ════════════ 共用：多项式岭回归（12 个点，真函数 sin 2πx，噪声 σ = 0.25） ════════════ */
  var SIG = 0.25, N = 12;
  function truth(x) { return Math.sin(2 * Math.PI * x); }
  var R = K.rng(11), xs = [], ys = [];
  for (var i = 0; i < N; i++) { var x = (i + 0.5) / N + (R.u() - 0.5) * 0.05; xs.push(x); ys.push(truth(x) + SIG * R.n()); }
  function feats(x, D) { var t = 2 * x - 1, o = [1]; for (var d = 1; d <= D; d++) o.push(Math.pow(t, d)); return o; }
  function solve(A, b) {               /* 列主元高斯消元 */
    var n = b.length, M = A.map(function (r, i) { return r.concat([b[i]]); });
    for (var c = 0; c < n; c++) {
      var p = c; for (var r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      var tmp = M[c]; M[c] = M[p]; M[p] = tmp;
      for (r = c + 1; r < n; r++) { var f = M[r][c] / M[c][c]; for (var k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    var w = new Array(n);
    for (r = n - 1; r >= 0; r--) { var s = M[r][n]; for (k = r + 1; k < n; k++) s -= M[r][k] * w[k]; w[r] = s / M[r][r]; }
    return w;
  }
  /* 最小化 Σ(y − φᵀw)² + λ Σ_{j≥1} w_j²（截距不惩罚） */
  function fit(lam, D) {
    D = D || 9;
    var P = D + 1, A = [], b = [];
    for (var i = 0; i < P; i++) { A.push(new Array(P).fill(0)); b.push(0); }
    xs.forEach(function (x, n) {
      var f = feats(x, D);
      for (var i = 0; i < P; i++) { b[i] += f[i] * ys[n]; for (var j = 0; j < P; j++) A[i][j] += f[i] * f[j]; }
    });
    for (i = 1; i < P; i++) A[i][i] += lam;
    var w = solve(A, b);
    return { w: w, D: D, f: function (x) { var ph = feats(x, D), s = 0; for (var i = 0; i < ph.length; i++) s += ph[i] * w[i]; return s; } };
  }
  function trainMSE(m) { var s = 0; xs.forEach(function (x, n) { var e = m.f(x) - ys[n]; s += e * e; }); return s / N; }
  function testMSE(m) { var s = 0, G = 400; for (var i = 0; i < G; i++) { var x = (i + 0.5) / G, e = m.f(x) - truth(x); s += e * e; } return s / G + SIG * SIG; }
  var LMIN = -8, LMAX = 2, LS = 1e-8;   /* LS：近似最小二乘（λ → 0） */
  var best = (function () {
    var b = { l: 0, v: Infinity };
    for (var l = LMIN; l <= LMAX + 1e-9; l += 0.05) { var v = testMSE(fit(Math.pow(10, l))); if (v < b.v) b = { l: l, v: v }; }
    return b;
  })();
  window.RidgeDemo = { fit: fit, trainMSE: trainMSE, testMSE: testMSE, xs: xs, ys: ys, truth: truth, best: best };

  function dataLayer(P) {
    P.curve(truth, { color: '#94A3B8', width: 2.5, dash: '8 6' });
    xs.forEach(function (x, n) { P.dot(x, ys[n], { r: 6.5, color: C('c6'), width: 2.5 }); });
  }

  var F = {};

  /* 速览页：训练误差与测试误差随 λ 的变化 */
  F['f-ucurve'] = function (svg) {
    var P = K.create(svg, { x: [LMIN, LMAX], y: [0, 0.35], m: [60, 12, 14, 44] });
    P.axes({ xticks: [-8, -6, -4, -2, 0, 2], yticks: [0, 0.1, 0.2, 0.3],
      xfmt: function (v) { return '$10^{' + v + '}$'; }, xlabel: '$\\lambda$' });
    var tr = [], te = [];
    for (var l = LMIN; l <= LMAX + 1e-9; l += 0.05) { var m = fit(Math.pow(10, l)); tr.push([l, trainMSE(m)]); te.push([l, testMSE(m)]); }
    P.hline(SIG * SIG, { color: '#CBD5E1', dash: '6 6', width: 1.5, under: true });
    P.curve(tr, { color: C('c1'), width: 3.5 });
    P.curve(te, { color: C('c2'), width: 3.5 });
    P.vline(best.l, { y1: 0.235, y0: best.v + 0.012, color: C('c2'), dash: '4 4', width: 1.5 });
    P.dot(best.l, best.v, { color: C('c2'), r: 7 });
    P.label(best.l, 0.25, '最优 $\\lambda$', { anchor: 'middle', size: 19, weight: 700, color: C('c2') });
    P.label(LMAX, SIG * SIG, '噪声 $\\sigma^2$', { anchor: 'end', dx: -6, dy: -10, cls: 's' });
  };

  /* 过拟合页：同一批数据，过拟合与合适的拟合（逐步出现） */
  F['f-overfit'] = function (svg) {
    var P = K.create(svg, { x: [0, 1], y: [-1.9, 1.9], m: [52, 12, 14, 40] });
    P.axes({ xticks: [0, 0.25, 0.5, 0.75, 1], yticks: [-1, 0, 1], xlabel: '$x$' });
    var g1 = K.el('g', { 'data-step': 1 }, P.data), g2 = K.el('g', { 'data-step': 2 }, P.data);
    var over = fit(LS), good = fit(Math.pow(10, best.l));
    g1.appendChild(P.curve(over.f, { color: C('c3'), width: 3.5, n: 800 }));
    g2.appendChild(P.curve(good.f, { color: C('c1'), width: 3.5 }));
    dataLayer(P);
  };

  /* 例题解答页：单个系数的均方误差随 λ 变化（w² = 1，σ² = 0.5） */
  F['f-mse1d'] = function (svg) {
    var w2 = 1, s2 = 0.5;
    var P = K.create(svg, { x: [0, 3], y: [0, 0.62], m: [60, 12, 14, 44] });
    P.axes({ xticks: [0, 0.5, 1, 1.5, 2, 2.5, 3], yticks: [0, 0.2, 0.4, 0.6], xlabel: '$\\lambda$' });
    var mse = function (l) { return (l * l * w2 + s2) / ((1 + l) * (1 + l)); };
    P.area(function (l) { return s2; }, mse, { a: 0, b: 2, fill: C('c5'), opacity: .14 });
    P.hline(s2, { color: C('c6'), dash: '8 6', width: 2.5 });
    P.curve(mse, { color: C('c1'), width: 3.5 });
    P.dot(0.5, mse(0.5), { color: C('c1'), r: 7 });
    P.vline(2, { y1: s2, y0: 0, color: '#CBD5E1', dash: '4 5', width: 1.5 });
    P.label(0.5, mse(0.5), '$\\lambda^*=\\sigma^2/w^2$', { anchor: 'middle', dy: 34, size: 20, weight: 700, color: C('c1') });
    P.label(3, s2, '最小二乘 $\\sigma^2$', { anchor: 'end', dx: -6, dy: 28, size: 19, color: C('c6') });
    P.label(1.05, 0.44, '岭回归更好', { anchor: 'middle', size: 19, color: '#047857', weight: 600 });
  };

  /* 比较页：系数随 λ 收缩 */
  F['f-path'] = function (svg) {
    var P = K.create(svg, { x: [-4, 2], y: [-3.2, 3.2], m: [56, 12, 14, 44] });
    P.axes({ xticks: [-4, -3, -2, -1, 0, 1, 2], yticks: [-3, -2, -1, 0, 1, 2, 3],
      xfmt: function (v) { return '$10^{' + v + '}$'; }, xlabel: '$\\lambda$' });
    var paths = [];
    for (var j = 1; j <= 9; j++) paths.push([]);
    for (var l = -4; l <= 2.0001; l += 0.04) {
      var w = fit(Math.pow(10, l), 9).w;
      for (j = 1; j <= 9; j++) paths[j - 1].push([l, Math.max(-3.6, Math.min(3.6, w[j]))]);
    }
    var cols = ['c1', 'c2', 'c3', 'c4', 'c5'];
    paths.forEach(function (p, j) { P.curve(p, { color: C(cols[j % 5]), width: 2.5, opacity: .9 }); });
    P.hline(0, { color: '#94A3B8', width: 1.5, under: true });
  };

  /* ════════════ “选择 λ”：交互演示 ════════════ */
  (function () {
    var svg = $('d-fit'); if (!svg) return;
    var P = K.create(svg, { x: [0, 1], y: [-1.9, 1.9], m: [52, 12, 14, 40] });
    P.axes({ xticks: [0, 0.25, 0.5, 0.75, 1], yticks: [-1, 0, 1], xlabel: '$x$' });
    var line = K.el('path', { fill: 'none', stroke: C('c1'), 'stroke-width': 3.5, 'stroke-linejoin': 'round' }, P.data);
    dataLayer(P);
    var inp = $('d-lam'), lam = best.l;
    var CAP = 0.5;   /* 读数条满格对应的误差；超过不再变长，以数字为准 */
    function draw() {
      var m = fit(Math.pow(10, lam)), d = '';
      for (var i = 0; i <= 400; i++) { var x = i / 400, y = Math.max(-2.2, Math.min(2.2, m.f(x))); d += (i ? 'L' : 'M') + P.X(x).toFixed(1) + ',' + P.Y(y).toFixed(1); }
      line.setAttribute('d', d);
      var a = trainMSE(m), b = testMSE(m);
      $('d-tr').textContent = a.toFixed(3); $('d-te').textContent = b.toFixed(3);
      $('d-btr').style.width = Math.min(100, a / CAP * 100) + '%';
      $('d-bte').style.width = Math.min(100, b / CAP * 100) + '%';
      $('d-lam-o').textContent = '10^' + lam.toFixed(1);
      if (window.katex) katex.render('10^{' + lam.toFixed(1).replace('-', '−') + '}', $('d-lam-o'));
      inp.value = lam;
    }
    var presets = { small: -8, opt: best.l, large: 2 };
    function setOn(id) { document.querySelectorAll('#d-btns .btn').forEach(function (b) { b.classList.toggle('on', b.id === id); }); }
    Object.keys(presets).forEach(function (k) {
      $('d-' + k).addEventListener('click', function () { lam = presets[k]; setOn('d-' + k); draw(); });
    });
    inp.addEventListener('input', function () { lam = +inp.value; setOn(null); draw(); });
    window.DeckUI && DeckUI.bindRange(inp);
    var pre = /[?&]fit=(small|opt|large)\b/.exec(location.search);
    if (pre) $('d-' + pre[1]).click(); else { setOn('d-opt'); draw(); }
  })();

  /* ════════════ “系数为什么会变大”：表格里的数值由同一套计算填入 ════════════ */
  (function () {
    var t = $('t-degree'); if (!t) return;
    t.querySelectorAll('tr[data-d]').forEach(function (tr) {
      var m = fit(LS, +tr.getAttribute('data-d')), td = tr.querySelectorAll('td');
      var mx = Math.max.apply(null, m.w.slice(1).map(Math.abs));
      td[1].textContent = trainMSE(m).toFixed(3); td[2].textContent = testMSE(m).toFixed(3);
      td[3].textContent = mx >= 100 ? mx.toExponential(1).replace('e+', ' × 10^') : mx.toFixed(2);
      if (window.katex && mx >= 100) {
        var e = Math.floor(Math.log10(mx)), c = (mx / Math.pow(10, e)).toFixed(1);
        katex.render(c + '\\times10^{' + e + '}', td[3]);
      }
    });
  })();

  /* ════════════ 封面：数据点 + 一条在“过拟合”与“合适”之间缓慢往复的曲线 ════════════ */
  (function () {
    var cv = $('coverFx'); if (!cv) return;
    var slide = cv.closest('.slide'), ctx = cv.getContext('2d');
    var still = document.documentElement.hasAttribute('data-still');
    var W = 1600, H = 900, k = 1, X0 = 0.60 * W, X1 = 0.96 * W, YC = 0.50 * H, YS = 0.16 * H;
    var mA = fit(LS), mB = fit(Math.pow(10, best.l));
    function sx(x) { return X0 + x * (X1 - X0); }
    function sy(y) { return YC - y * YS; }
    function resize() { var r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; k = (r.width / W) * dpr || dpr;
      cv.width = Math.round(W * k); cv.height = Math.round(H * k); }
    function frame(t) {
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, W, H);
      var e = still ? 1 : 0.5 - 0.5 * Math.cos(t / 5200 * Math.PI);
      ctx.beginPath();
      for (var i = 0; i <= 300; i++) { var x = i / 300, y = mA.f(x) * (1 - e) + mB.f(x) * e;
        y = Math.max(-2.1, Math.min(2.1, y)); if (i) ctx.lineTo(sx(x), sy(y)); else ctx.moveTo(sx(x), sy(y)); }
      ctx.strokeStyle = C('c2'); ctx.globalAlpha = .9; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.stroke(); ctx.globalAlpha = 1;
      xs.forEach(function (x, n) { ctx.beginPath(); ctx.arc(sx(x), sy(ys[n]), 8, 0, 2 * Math.PI);
        ctx.globalAlpha = .85; ctx.fillStyle = C('accent'); ctx.fill(); ctx.globalAlpha = 1; });
    }
    var raf = null;
    function loop(t) { frame(t); raf = requestAnimationFrame(loop); }
    function update() { var on = slide.classList.contains('is-active');
      if (on && !raf && !still) raf = requestAnimationFrame(loop); if (!on && raf) { cancelAnimationFrame(raf); raf = null; } }
    resize(); frame(0);
    window.addEventListener('resize', function () { resize(); frame(performance.now()); });
    new MutationObserver(update).observe(slide, { attributes: true, attributeFilter: ['class'] });
    update();
  })();

  Object.keys(F).forEach(function (id) { var s = $(id); if (s) F[id](s); });
})();
