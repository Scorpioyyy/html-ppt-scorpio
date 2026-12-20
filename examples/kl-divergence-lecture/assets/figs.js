/* figs.js — 静态示意图。每个函数对应 index.html 中一个 <svg id="...">，viewBox 尺寸在 HTML 里给定。
 * 颜色：p 浅蓝 / q 橙 / k1 玫红 / k2 紫 / k3 绿，与 style.css 中的 --cp --cq --k1 --k2 --k3 一致。 */
(function () {
  var K = window.KLPlot, npdf = K.npdf, ncdf = K.ncdf;
  var CP = '#0EA5E9', CQ = '#F97316', K1 = '#E11D48', K2 = '#8B5CF6', K3 = '#10B981', INK = '#334155', GR = '#94A3B8';
  function $(id) { return document.getElementById(id); }
  function fmt(v) { return String(v).replace('-', '−'); }

  var F = {};

  /* 引入：p log(p/q) 的面积 */
  F['f-intro'] = function (svg) {
    var p = function (x) { return npdf(x, 0, 1); }, q = function (x) { return npdf(x, 1, 1.5); };
    var g = function (x) { return p(x) * Math.log(p(x) / q(x)); };
    var P = K.create(svg, { x: [-4, 5], y: [-0.11, 0.42], m: [58, 12, 12, 40] });
    P.axes({ xticks: [-4, -2, 0, 2, 4], yticks: [0, 0.2, 0.4] });
    P.area(function (x) { return Math.max(g(x), 0); }, 0, { fill: '#334155', opacity: .16 });
    P.area(function (x) { return Math.min(g(x), 0); }, 0, { fill: K1, opacity: .28 });
    P.curve(p, { color: CP, width: 3.5 });
    P.curve(q, { color: CQ, width: 3.5 });
    P.curve(g, { color: '#334155', width: 2.5 });
    P.label(-3.8, 0.33, '面积 $= $0.35', { size: 21, weight: 700, color: INK });
    P.label(3.0, -0.07, '局部为负', { size: 18, color: K1 });
  };

  /* 信息量 −log2 p */
  F['f-info'] = function (svg) {
    var P = K.create(svg, { x: [0, 1.08], y: [0, 6], m: [48, 14, 12, 46] });
    P.axes({ xticks: [0, 0.25, 0.5, 0.75, 1], yticks: [0, 1, 2, 3, 4, 5, 6], xlabel: '$p$' });
    P.curve(function (x) { return -Math.log2(x); }, { color: CP, width: 3.5, a: 1 / 70, b: 1, n: 600 });
    var pts = [[1 / 2, '抛硬币得正面', '1 比特'], [1 / 6, '掷骰子得 6 点', '2.58 比特'], [1 / 32, '猜中 32 队冠军', '5 比特']];
    pts.forEach(function (d) {
      var y = -Math.log2(d[0]);
      P.vline(d[0], { y1: y, y0: 0, dash: '4 5', color: '#CBD5E1', width: 1.5 });
      P.dot(d[0], y, { color: CP, r: 7 });
      P.label(d[0], y, d[1] + '\u2002' + d[2], { dx: 16, dy: -12, size: 20, color: INK, weight: 600 });
    });
  };

  /* 交叉熵 = 熵 + KL 的比特条 */
  F['f-bits'] = function (svg) {
    var s = { W: 600, H: 230 }; svg.setAttribute('width', 600); svg.setAttribute('height', 230);
    var x0 = 30, u = 196; /* 每比特的像素 */
    function X(b) { return x0 + b * u; }
    var y = 92, h = 46;
    /* 上方括号：交叉熵 */
    K.el('path', { d: 'M' + X(0) + ',' + (y - 14) + 'v-10H' + X(2.625) + 'v10', fill: 'none', stroke: INK, 'stroke-width': 2 }, svg);
    K.label(svg, X(1.3125), y - 36, '交叉熵 $H(p,q)$ = 2.625 比特', { anchor: 'middle', size: 21, weight: 700, color: INK });
    K.el('rect', { x: X(0), y: y, width: 1.75 * u, height: h, rx: 6, fill: CP, 'fill-opacity': .85 }, svg);
    K.el('rect', { x: X(1.75) + 3, y: y, width: 0.875 * u - 3, height: h, rx: 6, fill: CQ, 'fill-opacity': .9 }, svg);
    K.label(svg, X(0.875), y + 31, '1.75', { anchor: 'middle', size: 21, weight: 700, color: '#fff' });
    K.label(svg, X(2.19), y + 31, '0.875', { anchor: 'middle', size: 21, weight: 700, color: '#fff' });
    /* 下方说明 */
    K.label(svg, X(0.875), y + h + 34, '熵 $H(p)$', { anchor: 'middle', size: 21, weight: 600, color: '#0369A1' });
    K.label(svg, X(0.875), y + h + 66, '按 $p$ 编码的码长', { anchor: 'middle', size: 19, color: '#64748B' });
    K.label(svg, X(2.19), y + h + 34, 'KL 散度', { anchor: 'middle', size: 21, weight: 600, color: '#C2410C' });
    K.label(svg, X(2.19), y + h + 66, '多花的比特', { anchor: 'middle', size: 19, color: '#64748B' });
  };

  /* log t 与切线 t − 1 */
  function tangent(svg, v, kMode) {
    var P = K.create(svg, { x: [0, 3], y: kMode ? [-1.6, 2.1] : [-2.5, 2.2], m: [56, 14, 18, 44] });
    P.axes({ xticks: [0, 1, 2, 3], yticks: kMode ? [-1, 0, 1, 2] : [-2, -1, 0, 1, 2], xlabel: '$' + v + '$' });
    P.hline(0, { under: true, color: '#CBD5E1', width: 1.5 });
    P.area(function (t) { return t - 1; }, function (t) { return Math.log(t); }, { a: 0.06, b: 3, fill: kMode ? K3 : CP, opacity: .16 });
    P.curve(function (t) { return t - 1; }, { color: '#475569', width: 2.5, dash: '9 7' });
    P.curve(function (t) { return Math.log(t); }, { color: kMode ? '#0369A1' : CP, width: 3.5, a: 0.06, b: 3 });
    P.dot(1, 0, { color: INK, r: 6 });
    P.label(2.35, 1.35, '$' + v + '-1$', { anchor: 'end', size: 22, color: '#475569', dx: -10 });
    P.label(2.85, Math.log(2.85), '$\\log ' + v + '$', { size: 22, color: kMode ? '#0369A1' : CP, dy: 32, anchor: 'middle' });
    if (kMode) {
      var r = 2.5, a = Math.log(r), b = r - 1;
      var ar = K.el('path', { d: 'M' + P.X(r) + ',' + (P.Y(b) + 4) + 'V' + (P.Y(a) - 4), stroke: K3, 'stroke-width': 3,
        'marker-start': 'url(#ah3)', 'marker-end': 'url(#ah3)' }, P.top);
      var defs = svg.querySelector('defs');
      var mk = K.el('marker', { id: 'ah3', viewBox: '0 0 10 10', refX: 5, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, defs);
      K.el('path', { d: 'M0,0L10,5L0,10z', fill: K3 }, mk);
      P.label(r, (a + b) / 2, '$k_3$', { dx: 14, dy: 8, size: 24, color: K3, weight: 700 });
      var r2 = 0.3;
      P.vline(r2, { y1: r2 - 1, y0: Math.log(r2), color: K3, width: 3 });
    }
  }
  F['f-tangent'] = function (svg) { tangent(svg, 't', false); };

  /* 非对称性：N(0,1) 与 N(0,2²) */
  F['f-asym'] = function (svg) {
    var P = K.create(svg, { x: [-6, 6], y: [0, 0.43], m: [56, 10, 14, 40] });
    P.axes({ xticks: [-6, -4, -2, 0, 2, 4, 6], yticks: [0, 0.2, 0.4] });
    P.area(function (x) { return npdf(x, 0, 1); }, 0, { fill: CP, opacity: .16 });
    P.area(function (x) { return npdf(x, 0, 2); }, 0, { fill: CQ, opacity: .12 });
    P.curve(function (x) { return npdf(x, 0, 1); }, { color: CP, width: 3.5 });
    P.curve(function (x) { return npdf(x, 0, 2); }, { color: CQ, width: 3.5 });
    P.label(4.4, 0.1, '$p$ 几乎为 0', { anchor: 'middle', size: 18, color: '#64748B' });
  };

  /* 例题：P 与 Q */
  var CC = ncdf(2) - ncdf(-5);
  function pstar(x) { return 0.6 * npdf(x, -3, 1) + 0.4 * npdf(x, 0, 1); }
  function pdens(x) { return (x >= -5 && x <= 2) ? pstar(x) / CC : 0; }
  F['f-prob'] = function (svg) {
    var P = K.create(svg, { x: [-6.5, 3.5], y: [0, 0.43], m: [56, 10, 12, 40] });
    P.axes({ xticks: [-6, -5, -4, -2, 0, 2], yticks: [0, 0.2, 0.4] });
    P.area(function (x) { return 0.43; }, 0, { a: -6.5, b: -5, fill: '#94A3B8', opacity: .12 });
    P.area(function (x) { return 0.43; }, 0, { a: 2, b: 3.5, fill: '#94A3B8', opacity: .12 });
    P.area(pdens, 0, { a: -5, b: 2, fill: CP, opacity: .2, n: 600 });
    P.curve(pdens, { color: CP, width: 3.5, a: -5, b: 2 });
    P.vline(-5, { y1: pdens(-5), y0: 0, color: CP, width: 3.5 });
    P.vline(2, { y1: pdens(2), y0: 0, color: CP, width: 3.5 });
    P.curve(function (x) { return npdf(x, 0, 1); }, { color: CQ, width: 3.5 });
    P.label(-5.75, 0.3, '截断', { anchor: 'middle', size: 18, color: '#64748B' });
    P.label(2.75, 0.3, '截断', { anchor: 'middle', size: 18, color: '#64748B' });
  };

  /* 例题 (2)：密度比（对数纵轴） */
  F['f-ratio'] = function (svg) {
    var P = K.create(svg, { x: [-5.3, 2.3], y: [0.1, 1e5], ylog: true, m: [70, 12, 16, 42] });
    P.axes({ xticks: [-5, -4, -3, -2, -1, 0, 1, 2], yticks: [0.1, 1, 10, 100, 1e3, 1e4, 1e5],
      yfmt: function (v) { return '$10^{' + Math.round(Math.log10(v)) + '}$'; } });
    var ratio = function (x) { return (0.6 * Math.exp(-3 * x - 4.5) + 0.4) / CC; };
    var M = ratio(-5);
    P.hline(M, { color: CQ, dash: '8 6', width: 2.5 });
    P.curve(ratio, { color: CP, width: 3.5, a: -5, b: 2 });
    P.dot(-5, M, { color: CQ, r: 7 });
    P.label(-5, M, '$M^*$', { dx: 22, dy: -12, size: 20, weight: 700, color: '#C2410C' });
    P.label(0.5, 6, '大部分区域 $p/q$ 远小于 $M^*$', { anchor: 'middle', size: 19, color: '#64748B' });
  };

  /* 例题 (3)：x < −2 的质量 */
  /* 直接抽样：未截断的混合 g 为提议，包络 g/C 在区间内与 p 重合；1/C ≈ 1.023 太小，峰顶另作放大图 */
  F['f-direct'] = function (svg) {
    function g(x) { return 0.6 * npdf(x, -3, 1) + 0.4 * npdf(x, 0, 1); }
    var C = ncdf(2) - ncdf(-5);
    function env(x) { return g(x) / C; }
    var P = K.create(svg, { x: [-7, 4.2], y: [0, 0.33], m: [48, 10, 10, 36] });
    P.axes({ xticks: [-5, -3, 0, 2], yticks: [0, 0.1, 0.2] });
    P.area(env, 0, { a: -7, b: -5, fill: GR, opacity: .35 });
    P.area(env, 0, { a: 2, b: 4.2, fill: GR, opacity: .35 });
    P.area(env, 0, { a: -5, b: 2, fill: CP, opacity: .2 });
    P.curve(env, { color: CP, width: 3.5, a: -5, b: 2 });
    P.vline(-5, { y1: env(-5), y0: 0, color: CP, width: 3 });
    P.vline(2, { y1: env(2), y0: 0, color: CP, width: 3 });
    P.curve(g, { color: GR, width: 2 });
    P.curve(env, { color: INK, width: 2, dash: '7 6' });
    P.label(-5.9, 0.055, '拒绝', { anchor: 'middle', size: 18, color: '#64748B' });
    P.label(3.0, 0.055, '拒绝', { anchor: 'middle', size: 18, color: '#64748B' });
    /* 峰顶放大：x ∈ [−3.15, −2.85] */
    var bx = 338, by = 4, bw = 200, bh = 86, cx = -3, hw = 0.15, y0 = 0.2325, y1 = 0.2505;
    function IX(x) { return bx + (x - cx + hw) / (2 * hw) * bw; }
    function IY(y) { return by + bh - (y - y0) / (y1 - y0) * bh; }
    var G = K.el('g', null, P.top);
    var sx = P.X(cx - 0.3), sw = P.X(cx + 0.3) - sx, sy = P.Y(0.256), sh = P.Y(0.227) - sy;
    K.el('rect', { x: sx, y: sy, width: sw, height: sh, rx: 3, fill: 'none', stroke: '#64748B', 'stroke-width': 1.5 }, G);
    K.el('line', { x1: sx + sw, y1: sy, x2: bx, y2: by + 2, stroke: GR, 'stroke-width': 1.2 }, G);
    K.el('line', { x1: sx + sw, y1: sy + sh, x2: bx, y2: by + bh - 2, stroke: GR, 'stroke-width': 1.2 }, G);
    K.el('rect', { x: bx, y: by, width: bw, height: bh, rx: 6, fill: '#fff', stroke: '#64748B', 'stroke-width': 1.5 }, G);
    function poly(f) {
      var d = '';
      for (var i = 0; i <= 60; i++) { var x = cx - hw + 2 * hw * i / 60; d += (i ? 'L' : 'M') + IX(x).toFixed(1) + ',' + IY(f(x)).toFixed(1); }
      return d;
    }
    K.el('path', { d: poly(env) + 'L' + (bx + bw) + ',' + (by + bh) + 'L' + bx + ',' + (by + bh) + 'Z', fill: CP, 'fill-opacity': .2 }, G);
    K.el('path', { d: poly(env), fill: 'none', stroke: CP, 'stroke-width': 4 }, G);
    K.el('path', { d: poly(env), fill: 'none', stroke: INK, 'stroke-width': 2, 'stroke-dasharray': '7 6' }, G);
    K.el('path', { d: poly(g), fill: 'none', stroke: GR, 'stroke-width': 3 }, G);
    var ax = IX(cx), a0 = IY(g(cx)) - 2, a1 = IY(env(cx)) + 4;
    K.el('line', { x1: ax, x2: ax, y1: a0, y2: a1 + 8, stroke: '#C2410C', 'stroke-width': 3 }, G);
    K.el('path', { d: 'M' + (ax - 7) + ',' + (a1 + 10) + 'L' + ax + ',' + a1 + 'L' + (ax + 7) + ',' + (a1 + 10) + 'Z', fill: '#C2410C' }, G);
    K.label(svg, ax, IY(g(cx)) + 27, '× $1/C$ ≈ 1.023', { anchor: 'middle', size: 19, weight: 600, color: '#C2410C', parent: G });
  };
  F['f-mass'] = function (svg) {
    var P = K.create(svg, { x: [-6, 3.5], y: [0, 0.43], m: [56, 10, 12, 40] });
    P.axes({ xticks: [-6, -4, -2, 0, 2], yticks: [0, 0.2, 0.4] });
    P.area(pdens, 0, { a: -5, b: -2, fill: CP, opacity: .35, n: 400 });
    P.area(function (x) { return npdf(x, 0, 1); }, 0, { a: -6, b: -2, fill: CQ, opacity: .45 });
    P.curve(pdens, { color: CP, width: 3.5, a: -5, b: 2 });
    P.vline(-5, { y1: pdens(-5), y0: 0, color: CP, width: 3.5 });
    P.curve(function (x) { return npdf(x, 0, 1); }, { color: CQ, width: 3.5 });
    P.vline(-2, { color: '#64748B', dash: '6 6', width: 2 });
    P.label(-5.85, 0.39, '$P$ 的质量：51%', { size: 21, weight: 700, color: '#0369A1' });
    P.label(-5.85, 0.39, '$Q$ 的质量：2.3%', { dy: 30, size: 21, weight: 700, color: '#C2410C' });
  };

  /* k1 的分布 */
  /* k1 / k2 / k3 的散点图：同一批 300 个样本（q = N(0,1)，p = N(0.1,1)）、同一纵轴，便于比较方差。
   * 种子 246 的样本有代表性：48% 的 k1 为负，标准差 0.101（理论值 0.100）。右侧线段为均值 ± 1 个理论标准差。 */
  var KS = (function () { var R = K.rng(246), a = []; for (var i = 0; i < 300; i++) a.push(-0.1 * R.n() + 0.005); return a; })();
  function kScatter(svg, o) {
    var TRUE = 0.005, RED = '#DC2626', v = KS.map(o.f), BG = '#CBD5E1';
    var P = K.create(svg, { x: [0, 301], y: [-0.32, 0.32], m: [56, 8, 92, 42] });
    P.axes({ xticks: [], yticks: [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3] });
    P.hline(0, { under: true, color: BG, width: 1.5 });
    v.forEach(function (y, i) {
      K.el('circle', { cx: P.X(i + 1), cy: P.Y(y), r: 3.8, fill: o.neg && y >= 0 ? '#94A3B8' : o.color, 'fill-opacity': .6 }, P.data);
    });
    P.hline(TRUE, { color: INK, width: 2, dash: '7 5' });
    /* 右侧：均值 ± 1 个标准差 */
    var bx = P.R + 18, y0 = P.Y(TRUE + o.sd), y1 = P.Y(TRUE - o.sd);
    [['M' + bx + ',' + y0 + 'V' + y1, 3], ['M' + (bx - 6) + ',' + y0 + 'h12M' + (bx - 6) + ',' + y1 + 'h12', 2.5]].forEach(function (d) {
      K.el('path', { d: d[0], stroke: o.color, 'stroke-width': d[1], fill: 'none' }, P.top);
    });
    K.label(svg, bx + 12, P.Y(TRUE) - 4, '标准差', { size: 18, color: '#475569', parent: P.top });
    K.label(svg, bx + 12, P.Y(TRUE) + 19, o.sdText, { size: 20, weight: 700, color: o.ink, parent: P.top });
    /* 放大图 */
    if (o.zoom) {
      var L = P.L + 64, R = P.R - 12, T = P.Y(0.31), B = P.Y(0.07), ym = 0.044;
      var ZX = function (i) { return L + 8 + i / 301 * (R - L - 16); }, ZY = function (y) { return B - 8 - y / ym * (B - T - 16); };
      K.el('rect', { x: P.L + 12, y: T, width: R - P.L - 12, height: B - T, rx: 6, fill: '#fff', stroke: '#94A3B8', 'stroke-width': 1.5 }, P.top);
      [0, 0.02, 0.04].forEach(function (t) {
        K.el('line', { x1: L, x2: R - 8, y1: ZY(t), y2: ZY(t), class: 'grid' }, P.top);
        K.label(svg, L - 8, ZY(t) + 6, String(t), { anchor: 'end', size: 18, color: '#64748B', parent: P.top });
      });
      v.forEach(function (y, i) { K.el('circle', { cx: ZX(i + 1), cy: ZY(y), r: 2.8, fill: o.color, 'fill-opacity': .6 }, P.top); });
      /* k2 的期望只画在小图里。真实值 0.0050125 按比例会与真值重合，应用户要求画在 0.0064 处以示区别 */
      if (o.mean) K.el('line', { x1: L, x2: R - 8, y1: ZY(o.mean), y2: ZY(o.mean), stroke: RED, 'stroke-width': 2.5 }, P.top);
      K.el('line', { x1: L, x2: R - 8, y1: ZY(TRUE), y2: ZY(TRUE), stroke: INK, 'stroke-width': 2, 'stroke-dasharray': '7 5' }, P.top);
      K.label(svg, (P.L + P.R) / 2, P.Y(-0.15) + 6, '全部非负（上方为纵轴放大图）', { anchor: 'middle', size: 19, weight: 600, color: o.ink, parent: P.top });
    }
    /* 图例（轴下方一行） */
    var ly = svg.viewBox.baseVal.height - 10, x = P.L + (o.neg ? 6 : 62);
    function dot(c, t, w) {
      K.el('circle', { cx: x + 5, cy: ly - 6, r: 5, fill: c, 'fill-opacity': .75 }, P.top);
      K.label(svg, x + 17, ly, t, { size: 19, color: INK, parent: P.top }); x += w;
    }
    if (o.neg) { dot(o.color, '$k_1<0$（48%）', 148); dot('#94A3B8', '$k_1≥0$', 88); } else { x = P.L + (o.mean ? 6 : 108); dot(o.color, o.name, 62); }
    K.el('line', { x1: x, x2: x + 28, y1: ly - 6, y2: ly - 6, stroke: INK, 'stroke-width': 2, 'stroke-dasharray': '7 5' }, P.top);
    K.label(svg, x + 36, ly, '真值 0.005', { size: 19, color: INK, parent: P.top });
    if (o.mean) {
      x += 152;
      K.el('line', { x1: x, x2: x + 28, y1: ly - 6, y2: ly - 6, stroke: RED, 'stroke-width': 2.5 }, P.top);
      K.label(svg, x + 36, ly, '$k_2$ 的期望 ' + o.meanText, { size: 19, color: INK, parent: P.top });
    }
  }
  F['f-k1'] = function (svg) { kScatter(svg, { f: function (k) { return k; }, color: K1, ink: '#BE123C', neg: true, sd: 0.1, sdText: '0.100' }); };
  F['f-k2'] = function (svg) { kScatter(svg, { f: function (k) { return k * k / 2; }, color: K2, ink: '#6D28D9', name: '$k_2$', zoom: true, mean: 0.0064, meanText: '0.0050125', sd: 0.00709, sdText: '0.007' }); };
  F['f-k3'] = function (svg) { kScatter(svg, { f: function (k) { return Math.exp(-k) - 1 + k; }, color: K3, ink: '#047857', name: '$k_3$', zoom: true, sd: 0.00708, sdText: '0.007' }); };
  /* 正向 KL：r log r 与减去控制变量之后 */
  F['f-fwd'] = function (svg) {
    var P = K.create(svg, { x: [0, 3.1], y: [-1, 2.2], m: [44, 8, 12, 36] });
    P.axes({ xticks: [0, 1, 2, 3], yticks: [0, 1, 2] });
    P.hline(0, { under: true, color: '#CBD5E1', width: 1.5 });
    var a = function (r) { return r * Math.log(r); };
    P.area(function (r) { return Math.min(a(r), 0); }, 0, { a: 0.001, b: 1, fill: GR, opacity: .25 });
    P.curve(a, { color: GR, width: 3.5, a: 0.001, b: 3.1 });
    P.curve(function (r) { return a(r) - (r - 1); }, { color: CP, width: 3.5, a: 0.001, b: 3.1 });
    P.dot(1, 0, { color: INK, r: 6 });
    P.label(0.42, -0.37, '为负', { anchor: 'middle', dy: 23, size: 18, color: '#64748B' });
  };

  /* 例题 (5)：h(z) 与 h(−z) 的非零区间（示意，横轴为 z） */
  F['f-anti'] = function (svg) {
    /* 纵轴为 sign(h)·log10(1+|h|)，0 与负值也能画；刻度标 h 的原始数值 */
    function s(v) { return (v < 0 ? -1 : 1) * Math.log10(1 + Math.abs(v)); }
    function h(z) { if (z < -5 || z > 2) return 0; var w = (0.6 * Math.exp(-3 * z - 4.5) + 0.4) / CC; return w * Math.log(w); }
    function a(z) { return s(h(z)); }
    function b(z) { return s(h(-z)); }
    function st(k, els) { els.forEach(function (e) { e.setAttribute('data-step', k); }); }
    var vals = [0, 10, 100, 1e3, 1e4, 1e5], P = K.create(svg, { x: [-5.2, 5.2], y: [-1.45, 5.9], m: [56, 6, 6, 34] });
    P.axes({ xticks: [-5, -2, 0, 2, 5], yticks: vals.map(s),
      yfmt: function (t) { return t < 0.5 ? '0' : '$10^{' + Math.round(t) + '}$'; } });
    /* 问题二：同时非零的区间 */
    st(4, [P.area(function () { return 5.9; }, -1.45, { a: -2, b: 2, fill: GR, opacity: .16 }),
      P.label(0, 2.6, '两者同时非零', { anchor: 'middle', dy: -8, size: 19, weight: 600, color: '#475569' }),
      P.label(0, 2.6, '$|h|$ ≤ 3.7', { anchor: 'middle', dy: 18, size: 19, color: '#475569' }),
      P.label(-5, a(-5), '可达 2.2×10⁵', { dx: 14, dy: 2, size: 19, weight: 700, color: '#0369A1' })]);
    function draw(f, e0, e1, color, width) {   /* 支撑集内的曲线、支撑集外的 0、两端的跳跃 */
      P.curve(f, { color: color, width: width, a: e0, b: e1 });
      /* 只画 [−5, 5]：更外面 h(z) 与 h(−z) 都是 0。支撑集外的 0 到“问题一”才出现 */
      st(3, [P.curve(function () { return 0; }, { color: color, width: width, a: Math.min(-5, e0), b: e0 }),
        P.curve(function () { return 0; }, { color: color, width: width, a: e1, b: Math.max(5, e1) })]);
      st(3, [e0, e1].filter(function (z) { return Math.abs(z) < 5; }).map(function (z) { return P.vline(z, { y1: Math.max(f(z), 0), y0: Math.min(f(z), 0), color: color, width: 1.5, dash: '4 4' }); }));
    }
    draw(b, -2, 5, CQ, 3);
    draw(a, -5, 2, CP, 3.5);
    P.label(-3.5, a(-3.5), '$h(z)$', { dx: 12, dy: -4, size: 21, color: '#0369A1' });
    P.label(3.5, b(3.5), '$h(-z)$', { dx: -12, dy: -4, anchor: 'end', size: 21, color: '#C2410C' });
    /* 问题一：同一个 z 处，h(z) 很大而 h(−z) = 0 */
    st(3, [P.vline(-4, { y1: a(-4), y0: 0, color: '#64748B', width: 2, dash: '5 5' }),
      P.dot(-4, a(-4), { color: CP, r: 6 }), P.dot(-4, 0, { color: CQ, r: 6 }),
      P.label(-4, 0, '$h(-z) = 0$', { dx: 0, dy: 25, anchor: 'middle', size: 19, weight: 600, color: '#C2410C' })]);
  };

  /* 交叉熵与均方误差：y = 1 时梯度大小随预测值的变化 */
  F['f-cegrad'] = function (svg) {
    var P = K.create(svg, { x: [0, 1.06], y: [0, 1.08], m: [44, 10, 10, 40] });
    P.axes({ xticks: [0, 0.5, 1], yticks: [0, 0.5, 1], xlabel: '$\\hat y$' });
    P.curve(function (t) { return 1 - t; }, { color: '#0EA5E9', width: 3.5, b: 1 });
    P.curve(function (t) { return t * (1 - t) * (1 - t); }, { color: CQ, width: 3.5, b: 1 });
    P.label(1.04, 1.0, '$y=1$ 时的 $|\\partial L/\\partial z|$', { anchor: 'end', size: 18, color: '#64748B', dy: 3 });  /* 比初稿（dy 6）上移 3px，与下面那行标签的上移量相同 */
    P.label(0.03, 0.215, '预测错误，梯度却趋于 0', { size: 18, color: '#C2410C' });
  };

  /* 现金流的现值：每年 100 元，按 γ = 0.8 折算到今天 */
  F['f-pv'] = function (svg) {
    var g = 0.8, P = K.create(svg, { x: [-0.6, 4.6], y: [0, 112], m: [52, 14, 12, 44] });
    P.axes({ xticks: [], yticks: [0, 50, 100] });
    var labs = ['今天', '1 年后', '2 年后', '3 年后', '4 年后'];
    for (var t = 0; t <= 4; t++) {
      var w = 0.56, x0 = P.X(t - w / 2), x1 = P.X(t + w / 2), v = 100 * Math.pow(g, t);
      K.el('rect', { x: x0, y: P.Y(100), width: x1 - x0, height: P.Y(0) - P.Y(100), rx: 4, fill: '#CBD5E1', 'fill-opacity': .55 }, P.data);
      K.el('rect', { x: x0, y: P.Y(v), width: x1 - x0, height: P.Y(0) - P.Y(v), rx: 4, fill: CP }, P.data);
      K.label(svg, (x0 + x1) / 2, P.Y(v) - 8, v.toFixed(0), { anchor: 'middle', size: 18, weight: 700, color: '#0369A1' });
      K.label(svg, (x0 + x1) / 2, P.B + 28, labs[t], { anchor: 'middle', cls: 's' });
      if (t) K.label(svg, (x0 + x1) / 2, P.Y(v) + 26, '×$γ^{' + t + '}$', { anchor: 'middle', size: 18, color: '#fff', weight: 700 });
    }
  };

  /* EM：ℓ(θ) 与下界 G。按例子真实计算：Y1,Y2 ~ Exp(θ)，y1 = 5，ℓ = log θ − 5θ，
   * G(θ|a) = ℓ(θ) − KL，KL = log(a/θ) + θ/a − 1；横轴用 u = log θ。元素带 data-step，随左侧文字分步出现。 */
  F['f-em'] = function (svg) {
    function l(u) { return u - 5 * Math.exp(u); }
    function kl(a, u) { return Math.log(a) - u + Math.exp(u) / a - 1; }
    function next(a) { return 2 * a / (5 * a + 1); }
    var t0 = 0.025, t1 = next(t0), t2 = next(t1), u0 = Math.log(t0), u1 = Math.log(t1), u2 = Math.log(t2);
    var Y0 = -4.35, P = K.create(svg, { x: [Math.log(0.0135), Math.log(0.42)], y: [Y0, -2.45], m: [24, 10, 14, 44] });
    P.axes({ xticks: [], yticks: [], xlabel: '$θ$' });
    function st(k, els) { els.forEach(function (e) { e.setAttribute('data-step', k); }); }
    function G(a) { return function (u) { return l(u) - kl(a, u); }; }
    function mark(u, name, top) {   /* top：虚线的上端，有 KL 线段时从线段下端开始 */
      return [P.vline(u, { y1: top === undefined ? l(u) : top, y0: Y0, dash: '4 5', color: '#94A3B8', width: 1.5 }),
        P.dot(u, l(u), { color: INK, r: 6 }),
        P.label(u, Y0, name, { anchor: 'middle', dy: 30, size: 20, color: INK })];
    }
    function gap(a, u) {
      return [P.vline(u, { y1: l(u), y0: G(a)(u), color: CQ, width: 5 })];
    }
    P.curve(l, { color: INK, width: 3.5 });
    P.label(Math.log(0.3), l(Math.log(0.3)), '$ℓ(θ)$', { dx: 4, dy: -14, size: 21, color: INK });
    mark(u0, '$θ^{(t)}$');
    /* E 步：下界在 θ^(t) 处相切 */
    st(1, [P.curve(G(t0), { color: CP, width: 3, dash: '9 7' }),
      P.label(-2.42, G(t0)(-2.42), '$G(θ|θ^{(t)})$', { dx: 10, dy: 4, size: 20, color: '#0369A1' })]);
    /* M 步：走到下界最高点，KL 变正 */
    var g1 = gap(t0, u1), m1 = mark(u1, '$θ^{(t+1)}$', G(t0)(u1));
    st(2, g1.concat(m1, [P.label(u1, (l(u1) + G(t0)(u1)) / 2, 'KL', { dx: 11, dy: 9, size: 20, weight: 700, color: '#C2410C' })]));
    /* 下一轮 */
    st(3, [P.curve(G(t1), { color: CP, width: 3, dash: '9 7', opacity: .55 })].concat(gap(t1, u2), mark(u2, '$θ^{(t+2)}$', G(t1)(u2)),
      [P.label(-1.88, G(t1)(-1.88), '$G(θ|θ^{(t+1)})$', { dx: 12, dy: 4, size: 20, color: '#0369A1' })]));
  };

  /* 附录：熵、条件熵与互信息的维恩图 */
  F['f-venn'] = function (svg) {
    svg.setAttribute('width', 650); svg.setAttribute('height', 262);
    var r = 100, cy = 110, x1 = 269, x2 = 381;   /* 圆心距 112：三个区域的标签两侧都留出空隙 */
    [[x1, CP], [x2, CQ]].forEach(function (c) {
      K.el('circle', { cx: c[0], cy: cy, r: r, fill: c[1], 'fill-opacity': .16, stroke: c[1], 'stroke-width': 3 }, svg);
    });
    function t(x, y, s, o) { K.label(svg, x, y, s, Object.assign({ anchor: 'middle', size: 21, color: INK }, o)); }
    t((x1 + x2) / 2 - r - 2.5, cy + 7, '$H(X|Y)$'); t((x1 + x2) / 2 + r + 2.5, cy + 7, '$H(Y|X)$');
    t((x1 + x2) / 2, cy + 7, '$I(X;Y)$', { weight: 700 });
    t(x1 - r - 8, cy - r + 22, '$H(X)$', { anchor: 'end', size: 22, weight: 700, color: '#0369A1' });
    t(x2 + r + 8, cy - r + 22, '$H(Y)$', { anchor: 'start', size: 22, weight: 700, color: '#C2410C' });
    /* 下方的括线：整个并集是联合熵 */
    var a = x1 - r, b = x2 + r, y = cy + r + 12;
    K.el('path', { d: 'M' + a + ',' + y + 'v10H' + b + 'v-10', fill: 'none', stroke: '#64748B', 'stroke-width': 2 }, svg);
    t((a + b) / 2, y + 34, '$H(X,Y)$', { size: 22, weight: 700 });
  };
  /* 附录：两个不重叠的分布 */
  F['f-apart'] = function (svg) {
    var A = 2, B = 8, h = 1.1, P = K.create(svg, { x: [0, 10], y: [0, 1.62], m: [10, 4, 10, 14] });
    P.axes({ xticks: [], yticks: [], yaxis: false });
    [[A, CP, '$p$', '#0369A1'], [B, CQ, '$q$', '#C2410C']].forEach(function (c) {
      var f = function (x) { var z = (x - c[0]) / h; return Math.abs(z) < 1 ? (1 + Math.cos(Math.PI * z)) / 2 : 0; };
      P.area(f, 0, { a: c[0] - h, b: c[0] + h, fill: c[1], opacity: .2 });
      P.curve(f, { color: c[1], width: 3.5, a: c[0] - h, b: c[0] + h });
      P.label(c[0], 1, c[2], { anchor: 'middle', dy: -12, size: 22, weight: 700, color: c[3] });
      P.vline(c[0], { y1: 0.94, y0: 0, color: GR, width: 1.5, dash: '4 5' });
    });
    var y = P.Y(0.42), a = P.X(A), b = P.X(B);
    K.el('path', { d: 'M' + (a + 8) + ',' + y + 'H' + (b - 8), stroke: INK, 'stroke-width': 2 }, P.top);
    [[a + 2, 1], [b - 2, -1]].forEach(function (e) {
      K.el('path', { d: 'M' + e[0] + ',' + y + 'l' + 11 * e[1] + ',-6v12z', fill: INK }, P.top);
    });
    K.label(svg, (a + b) / 2, y - 10, '$d$', { anchor: 'middle', size: 22, color: INK, parent: P.top });
  };

  function drawAll() {
    Object.keys(F).forEach(function (id) {
      var s = $(id);
      if (!s) return;
      s.innerHTML = '';
      F[id](s);
      /* 图内元素也可带 data-step：重画后按所在页当前的步数恢复显示状态 */
      var sl = s.closest('.slide'), k = sl && sl._step || 0, nums = sl && sl._stepNums || [];
      s.querySelectorAll('[data-step]').forEach(function (e) {
        e.classList.toggle('step-on', k > 0 && +e.getAttribute('data-step') <= nums[k - 1]);
      });
    });
  }
  /* KaTeX 字体加载完成后再画，SVG 中的数学字体才能正确测量 */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawAll);
  drawAll();
})();
