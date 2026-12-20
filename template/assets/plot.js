/* plot.js — 演示文稿内所有函数图的统一绘图工具（纯 SVG，无依赖）
 *
 * 用法：
 *   var P = DeckPlot.create(svg, { x:[x0,x1], y:[y0,y1], m:[左,上,右,下], ylog:false });
 *   P.axes({ xticks:[...], yticks:[...], xfmt, yfmt, grid:true });
 *   P.area(f, g, { fill:'#..', opacity:.25 });      // f 与 g（数或函数）之间填色
 *   P.curve(f, { color, width, dash });              // f 为函数或 [[x,y],...] 点列
 *   P.vline(x, {...}); P.hline(y, {...}); P.dot(x, y, {...});
 *   P.label(x, y, '文字 $p(x)$', { anchor, dx, dy, color, cls });  // 数据坐标
 *   P.arrow(x1, y1, x2, y2, { color, width, both })  // 数据坐标的箭头
 *   DeckPlot.label(svg, px, py, str, opts)                           // 像素坐标
 *   DeckPlot.color('c1')  读 style.css 里的颜色变量（--c1…--c6、--accent 等），图与图例同色
 *   DeckPlot.rng(seed)    可复现的随机数：.u() 均匀、.n() 标准正态；同一批样本跨页复用时用同一个种子
 *
 * 标签里 $...$ 之间按数学字体（KaTeX_Math 斜体）排版，支持 x_1 / x_{ref} 下标与 x^2 上标。
 * SVG 的 width/height 设为 viewBox 尺寸：1 个 viewBox 单位 = 1 个设计像素，字号即实际字号。
 */
(function () {
  var NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function vb(svg) {
    var v = svg.getAttribute('viewBox').split(/[\s,]+/).map(Number);
    svg.setAttribute('width', v[2]); svg.setAttribute('height', v[3]);
    return { W: v[2], H: v[3] };
  }

  /* 文字：$...$ 内为数学斜体；数学内 _ 与 ^ 生成上下标 */
  function label(svg, px, py, str, o) {
    o = o || {};
    var t = el('text', { x: px, y: py, 'text-anchor': o.anchor || 'start', class: 't ' + (o.cls || ''),
      'dominant-baseline': o.base || 'auto' }, o.parent || svg);
    if (o.color) t.style.fill = o.color;
    if (o.size) t.style.fontSize = o.size + 'px';
    if (o.weight) t.style.fontWeight = o.weight;
    var parts = String(str).split('$');
    parts.forEach(function (seg, i) {
      if (!seg) return;
      if (i % 2 === 0) { el('tspan', null, t).textContent = seg; return; }
      /* 数学段：先替换少量宏，再逐个解析下标/上标 */
      seg = seg.replace(/\\approx/g, '≈').replace(/\\mu/g, 'μ').replace(/\\lambda/g, 'λ')
               .replace(/\\sigma/g, 'σ').replace(/\\infty/g, '∞').replace(/\\log\s*/g, '⁡log ')
               .replace(/\\,/g, ' ').replace(/\\hat\s*y/g, 'ŷ').replace(/\\partial\s*/g, '∂');
      var re = /([_^])(\{[^}]*\}|.)/g, last = 0, m, shift = 0;
      function plain(s) {
        if (!s) return;
        /* 字母用斜体数学字体，其余（数字、括号、运算符、log）用正体 */
        s.split(/(⁡log|[A-Za-zα-ωŷ∂]+)/).forEach(function (u, j) {
          if (!u) return;
          var up = u.charAt(0) === '⁡';
          if (up) u = u.slice(1);
          var sp = el('tspan', { class: (j % 2 && !up) ? 'm' : 'mr' }, t);
          if (shift) { sp.setAttribute('dy', -shift); shift = 0; }
          sp.textContent = u.replace(/-/g, '−');
        });
      }
      while ((m = re.exec(seg))) {
        plain(seg.slice(last, m.index));
        var body = m[2].charAt(0) === '{' ? m[2].slice(1, -1) : m[2];
        var d = m[1] === '_' ? 6 : -9;
        var sub = el('tspan', { dy: d + shift * 0, 'font-size': '72%' }, t);
        sub.setAttribute('class', /^[A-Za-z]+$/.test(body) ? 'm' : 'mr');
        sub.textContent = body.replace(/-/g, '−');
        shift = d;
        last = re.lastIndex;
      }
      plain(seg.slice(last));
      if (shift) { var z = el('tspan', { dy: -shift }, t); z.textContent = '​'; shift = 0; }
    });
    return t;
  }

  function create(svg, o) {
    var s = vb(svg), m = o.m || [70, 20, 20, 50];
    var x0 = o.x[0], x1 = o.x[1], y0 = o.y[0], y1 = o.y[1], ylog = !!o.ylog;
    var L = m[0], T = m[1], R = s.W - m[2], B = s.H - m[3];
    function X(v) { return L + (v - x0) / (x1 - x0) * (R - L); }
    function Y(v) {
      if (ylog) v = Math.log10(Math.max(v, 1e-300));
      var a = ylog ? Math.log10(y0) : y0, b = ylog ? Math.log10(y1) : y1;
      return B - (v - a) / (b - a) * (B - T);
    }
    var clipId = 'clip' + Math.random().toString(36).slice(2, 8);
    var defs = el('defs', null, svg);
    var cp = el('clipPath', { id: clipId }, defs);
    el('rect', { x: L, y: T - 2, width: R - L, height: B - T + 4 }, cp);
    var gGrid = el('g', null, svg), gData = el('g', { 'clip-path': 'url(#' + clipId + ')' }, svg), gTop = el('g', null, svg);

    function pts(f, n, a, b) {
      if (Array.isArray(f)) return f;
      n = n || 480; a = a === undefined ? x0 : a; b = b === undefined ? x1 : b;
      var out = [];
      for (var i = 0; i <= n; i++) { var x = a + (b - a) * i / n, y = f(x); if (isFinite(y)) out.push([x, y]); }
      return out;
    }
    function path(p) {
      return p.map(function (q, i) { return (i ? 'L' : 'M') + X(q[0]).toFixed(2) + ',' + Y(q[1]).toFixed(2); }).join('');
    }

    var P = {
      X: X, Y: Y, L: L, T: T, R: R, B: B, W: s.W, H: s.H, svg: svg, top: gTop, data: gData,
      axes: function (a) {
        a = a || {};
        var xf = a.xfmt || function (v) { return String(v).replace('-', '−'); };
        var yf = a.yfmt || function (v) { return String(v).replace('-', '−'); };
        (a.yticks || []).forEach(function (v) {
          if (a.grid !== false) el('line', { x1: L, x2: R, y1: Y(v), y2: Y(v), class: 'grid' }, gGrid);
          label(svg, L - 10, Y(v) + 6, yf(v), { anchor: 'end', cls: 's', parent: gGrid });
        });
        (a.xticks || []).forEach(function (v) {
          if (a.xgrid) el('line', { x1: X(v), x2: X(v), y1: T, y2: B, class: 'grid' }, gGrid);
          el('line', { x1: X(v), x2: X(v), y1: B, y2: B + 6, class: 'ax' }, gGrid);
          label(svg, X(v), B + 28, xf(v), { anchor: 'middle', cls: 's', parent: gGrid });
        });
        el('line', { x1: L, x2: R, y1: B, y2: B, class: 'ax' }, gGrid);
        if (a.yaxis !== false) el('line', { x1: L, x2: L, y1: T, y2: B, class: 'ax' }, gGrid);
        /* 横轴名放在轴线右端上方，避免与最后一个刻度重叠 */
        if (a.xlabel) label(svg, R - 4, B - 12, a.xlabel, { anchor: 'end', cls: 's', parent: gGrid, size: 20 });
        if (a.ylabel) label(svg, L + 10, T + 6, a.ylabel, { cls: 's', parent: gGrid, base: 'hanging' });
        return P;
      },
      curve: function (f, c) {
        c = c || {};
        var p = el('path', { d: path(pts(f, c.n, c.a, c.b)), fill: 'none', stroke: c.color || '#334155',
          'stroke-width': c.width || 3, 'stroke-dasharray': c.dash, 'stroke-linejoin': 'round', 'stroke-linecap': 'round',
          opacity: c.opacity }, c.top ? gTop : gData);
        return p;
      },
      area: function (f, g, c) {
        c = c || {};
        var a = c.a === undefined ? x0 : c.a, b = c.b === undefined ? x1 : c.b, n = c.n || 480;
        var gf = typeof g === 'function' ? g : function () { return g || 0; };
        var up = pts(f, n, a, b), lo = pts(gf, n, a, b).reverse();
        var p = el('path', { d: path(up) + path(lo).replace(/^M/, 'L') + 'Z', fill: c.fill || '#0EA5E9',
          'fill-opacity': c.opacity === undefined ? .2 : c.opacity, stroke: 'none' }, gData);
        return p;
      },
      vline: function (x, c) {
        c = c || {};
        return el('line', { x1: X(x), x2: X(x), y1: c.y1 !== undefined ? Y(c.y1) : T, y2: c.y0 !== undefined ? Y(c.y0) : B,
          stroke: c.color || '#94A3B8', 'stroke-width': c.width || 2, 'stroke-dasharray': c.dash }, c.under ? gGrid : gTop);
      },
      hline: function (y, c) {
        c = c || {};
        return el('line', { x1: c.x0 !== undefined ? X(c.x0) : L, x2: c.x1 !== undefined ? X(c.x1) : R, y1: Y(y), y2: Y(y),
          stroke: c.color || '#94A3B8', 'stroke-width': c.width || 2, 'stroke-dasharray': c.dash }, c.under ? gGrid : gTop);
      },
      dot: function (x, y, c) {
        c = c || {};
        return el('circle', { cx: X(x), cy: Y(y), r: c.r || 6, fill: c.fill || '#fff', stroke: c.color || '#334155',
          'stroke-width': c.width || 3 }, gTop);
      },
      label: function (x, y, str, c) {
        c = c || {};
        return label(svg, X(x) + (c.dx || 0), Y(y) + (c.dy || 0), str, Object.assign({ parent: gTop }, c));
      },
      arrow: function (xa, ya, xb, yb, c) {
        c = c || {};
        var col = c.color || '#334155', id = 'ah' + Math.random().toString(36).slice(2, 8);
        var mk = el('marker', { id: id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6,
          orient: 'auto-start-reverse' }, defs);
        el('path', { d: 'M0,0L10,5L0,10z', fill: col }, mk);
        return el('line', { x1: X(xa), y1: Y(ya), x2: X(xb), y2: Y(yb), stroke: col, 'stroke-width': c.width || 2.5,
          'marker-end': 'url(#' + id + ')', 'marker-start': c.both ? 'url(#' + id + ')' : null }, gTop);
      },
      clear: function () { gData.innerHTML = ''; gTop.innerHTML = ''; }
    };
    return P;
  }

  /* 常用密度 */
  var S2PI = Math.sqrt(2 * Math.PI);
  function npdf(x, mu, s) { var z = (x - mu) / s; return Math.exp(-0.5 * z * z) / (s * S2PI); }
  function erf(x) { /* Abramowitz–Stegun 7.1.26 */
    var s = x < 0 ? -1 : 1; x = Math.abs(x);
    var t = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return s * y;
  }
  function ncdf(x) { return 0.5 * (1 + erf(x / Math.SQRT2)); }

  /* 可复现的伪随机数：mulberry32 + Box–Muller */
  function rng(seed) {
    var a = seed >>> 0;
    function u() { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    var spare = null;
    function n() {
      if (spare !== null) { var s = spare; spare = null; return s; }
      var r, x, y; do { x = 2 * u() - 1; y = 2 * u() - 1; r = x * x + y * y; } while (r >= 1 || r === 0);
      var k = Math.sqrt(-2 * Math.log(r) / r); spare = y * k; return x * k;
    }
    return { u: u, n: n };
  }

  /* 读 CSS 颜色变量：DeckPlot.color('c1') → '#0EA5E9' */
  function color(name) {
    var v = getComputedStyle(document.documentElement).getPropertyValue('--' + name.replace(/^--/, ''));
    return (v || '').trim() || '#334155';
  }

  window.DeckPlot = { create: create, label: label, el: el, npdf: npdf, ncdf: ncdf, rng: rng, color: color };
})();
