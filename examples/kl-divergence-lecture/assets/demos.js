/* demos.js — 两个交互演示
 *   演示一（正向与反向 KL）：#d1-plot 640×250，p = 0.5·N(−2,0.7²) + 0.5·N(2,0.7²)，q = N(μ,σ²)
 *   演示二（反向 KL 的三种估计量）：#d2-plot 860×470，q = N(0,1)，p = N(μ,1)
 * URL 参数（仅用于截图检查）：?d1=μ,σ 或 ?d1=fwd / rev（点击“最优”按钮）预设演示一；?d2=μ 预设演示二。 */
(function () {
  var K = window.KLPlot;
  var CP = '#0EA5E9', CQ = '#F97316', K1 = '#E11D48', K2 = '#8B5CF6', K3 = '#10B981', INK = '#334155';
  function $(id) { return document.getElementById(id); }
  var LOG2PI = Math.log(2 * Math.PI);
  function lnorm(x, m, s) { var z = (x - m) / s; return -0.5 * z * z - Math.log(s) - 0.5 * LOG2PI; }

  /* 点过的按钮立即失焦：否则之后按空格会再次触发按钮，同时翻页 */
  document.querySelectorAll('.deck .btn').forEach(function (b) {
    b.addEventListener('click', function () { b.blur(); });
  });

  /* ════════════ 演示一：正向与反向 KL ════════════ */
  (function () {
    var svg = $('d1-plot'); if (!svg) return;
    var A = 2, S = 0.7;
    function lp(x) { var a = lnorm(x, -A, S), b = lnorm(x, A, S), m = Math.max(a, b);
      return m + Math.log(0.5 * Math.exp(a - m) + 0.5 * Math.exp(b - m)); }
    function kl(mu, sd) {
      var lo = Math.min(-8, mu - 9 * sd), hi = Math.max(8, mu + 9 * sd), n = 4000, h = (hi - lo) / n, f = 0, r = 0;
      for (var i = 0; i <= n; i++) {
        var x = lo + i * h, a = lp(x), b = lnorm(x, mu, sd), w = (i === 0 || i === n) ? 0.5 : 1;
        f += w * Math.exp(a) * (a - b);
        r += w * Math.exp(b) * (b - a);
      }
      return [f * h, r * h];
    }
    var FWD = [0, Math.sqrt(S * S + A * A)];
    /* 反向最优：在当前所在一侧做局部搜索（坐标下降） */
    function revOpt(sign) {
      var m = sign * A, s = S, step = 0.2;
      for (var it = 0; it < 60; it++) {
        var best = kl(m, s)[1], moved = false;
        [[step, 0], [-step, 0], [0, step], [0, -step]].forEach(function (d) {
          var mm = m + d[0], ss = Math.max(0.3, s + d[1]), v = kl(mm, ss)[1];
          if (v < best - 1e-9) { best = v; m = mm; s = ss; moved = true; }
        });
        if (!moved) step /= 2;
        if (step < 0.002) break;
      }
      return [m, s];
    }
    var REV = { '1': revOpt(1), '-1': revOpt(-1) };

    var P = K.create(svg, { x: [-6, 6], y: [0, 0.62], m: [52, 10, 14, 40] });
    P.axes({ xticks: [-6, -4, -2, 0, 2, 4, 6], yticks: [0, 0.2, 0.4, 0.6] });
    var g = K.el('g', null, P.data);
    var pcurve = function (x) { return Math.exp(lp(x)); };
    P.area(pcurve, 0, { fill: CP, opacity: .2 });
    P.curve(pcurve, { color: CP, width: 3.5 });
    var qArea = K.el('path', { fill: CQ, 'fill-opacity': .14 }, P.data);
    var qLine = K.el('path', { fill: 'none', stroke: CQ, 'stroke-width': 3.5, 'stroke-linejoin': 'round' }, P.data);
    var GAP = 14.5;   /* p、q 标签的基线到各自峰顶的距离（px），两者相同 */
    K.label(svg, P.X(-A), P.Y(pcurve(-A)) - GAP, '$p$', { anchor: 'middle', size: 22, color: '#0369A1', weight: 700 });
    var qLab = K.label(svg, 0, 0, '$q$', { anchor: 'middle', size: 22, color: '#C2410C', weight: 700 });
    /* 峰最高时标签略高出绘图区：允许画到 svg 外；底色描边盖住穿过字母的网格线 */
    svg.style.overflow = 'visible';
    qLab.style.paintOrder = 'stroke'; qLab.style.stroke = '#F8FAFC'; qLab.style.strokeWidth = '5px';

    var mu = 0, sd = 1;
    var iMu = $('d1-mu'), iSd = $('d1-sd');
    function draw() {
      var d = '', n = 360;
      for (var i = 0; i <= n; i++) {
        var x = -6 + 12 * i / n, y = Math.exp(lnorm(x, mu, sd));
        d += (i ? 'L' : 'M') + P.X(x).toFixed(1) + ',' + P.Y(Math.min(y, 0.7)).toFixed(1);
      }
      qLine.setAttribute('d', d);
      qArea.setAttribute('d', d + 'L' + P.X(6) + ',' + P.Y(0) + 'L' + P.X(-6) + ',' + P.Y(0) + 'Z');
      var top = Math.exp(lnorm(mu, mu, sd));
      /* 标签始终在峰顶正上方 GAP 处，位置随 μ、σ 连续变化，动画中不跳 */
      qLab.setAttribute('x', P.X(Math.max(-5.6, Math.min(5.6, mu))));
      qLab.setAttribute('y', P.Y(Math.min(top, 0.62)) - GAP);
      var v = kl(mu, sd);
      $('d1-vf').textContent = v[0].toFixed(2);
      $('d1-vr').textContent = v[1].toFixed(2);
      $('d1-bf').style.width = Math.min(100, v[0] / 4 * 100) + '%';
      $('d1-br').style.width = Math.min(100, v[1] / 4 * 100) + '%';
      $('d1-mu-o').textContent = mu.toFixed(2).replace('-', '−');
      $('d1-sd-o').textContent = sd.toFixed(2);
      iMu.value = mu; iSd.value = sd;
    }
    var anim = null;
    function animateTo(m2, s2) {
      if (anim) cancelAnimationFrame(anim);
      var m1 = mu, s1 = sd, t0 = performance.now(), D = 700;
      if (document.documentElement.hasAttribute('data-still') || document.hidden) { mu = m2; sd = s2; draw(); return; }
      (function step(t) {
        var k = Math.min(1, (t - t0) / D), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        mu = m1 + (m2 - m1) * e; sd = s1 + (s2 - s1) * e; draw();
        if (k < 1) anim = requestAnimationFrame(step);
      })(t0);
    }
    function setOn(b) { ['d1-fwd', 'd1-rev'].forEach(function (id) { $(id).classList.toggle('on', id === b); }); }
    iMu.addEventListener('input', function () { mu = +iMu.value; setOn(null); draw(); });
    iSd.addEventListener('input', function () { sd = +iSd.value; setOn(null); draw(); });
    $('d1-fwd').addEventListener('click', function () { setOn('d1-fwd'); animateTo(FWD[0], FWD[1]); });
    $('d1-rev').addEventListener('click', function () {
      setOn('d1-rev'); var r = REV[mu < 0 ? '-1' : '1']; animateTo(r[0], r[1]);
    });
    /* 滑块：拖动结束即失焦，翻页笔与 ← → 继续用于翻页；用 Tab 选中滑块时方向键只调滑块 */
    ['d1-mu', 'd1-sd'].forEach(function (id) {
      var el = $(id);
      el.addEventListener('keydown', function (e) { e.stopPropagation(); });
      el.addEventListener('change', function () { el.blur(); });
      el.addEventListener('pointerup', function () { setTimeout(function () { el.blur(); }, 0); });
    });
    var pre = /[?&]d1=([-\d.]+),([\d.]+)/.exec(location.search);
    if (pre) { mu = +pre[1]; sd = +pre[2]; }
    draw();
    var opt = /[?&]d1=(fwd|rev)\b/.exec(location.search);   /* 预设为点击了对应按钮（导出 PDF 用） */
    if (opt) $('d1-' + opt[1]).click();
  })();

  /* ════════════ 演示二：三种估计量 ════════════ */
  (function () {
    var svg = $('d2-plot'); if (!svg) return;
    var NP = 5000, seed = 394, MU = 0.1;
    var P = K.create(svg, { x: [1, Math.log10(NP)], y: [-2, 4], m: [64, 12, 26, 46] });
    P.axes({ xticks: [1, 2, 3, Math.log10(NP)], yticks: [-2, -1, 0, 1, 2, 3, 4],
      xfmt: function (u) { return String(Math.round(Math.pow(10, u))); },
      yfmt: function (v) { return String(v).replace('-', '−'); } });
    P.hline(1, { color: '#64748B', dash: '8 6', width: 2, under: true });
    /* 色带：前 n 个样本均值的 ±1 个标准差（理论值，按 1/√n 收窄）；细线：一次模拟 */
    var bands = [[K1, .13], [K2, .16], [K3, .18]].map(function (c) {
      return K.el('path', { fill: c[0], 'fill-opacity': c[1], stroke: 'none' }, P.data);
    });
    var lines = [K1, K2, K3].map(function (c, i) {
      return K.el('path', { fill: 'none', stroke: c, 'stroke-width': i ? 3 : 2.5, 'stroke-linejoin': 'round' }, P.data);
    });

    /* 右图：同一组模拟样本的前 n 个均值 */
    function run() {
      var R = K.rng(seed * 7919 + Math.round(MU * 1000)), tr = MU * MU / 2;
      var s = [0, 0, 0], path = [[], [], []], marks = {}, nm = 30;
      for (var j = 0; j <= nm; j++) marks[Math.round(Math.pow(10, 1 + (Math.log10(NP) - 1) * j / nm))] = 1;
      for (var i = 1; i <= NP; i++) {
        var lr = MU * R.n() - MU * MU / 2, r = Math.exp(lr);
        var k = [-lr, 0.5 * lr * lr, (r - 1) - lr];
        for (var c = 0; c < 3; c++) { s[c] += k[c]; if (marks[i]) path[c].push([Math.log10(i), s[c] / i / tr]); }
      }
      return path;
    }
    /* 表格：理论值（尾部很重，μ = 2 时 100 万个样本的标准差仍明显偏低，所以不用模拟） */
    function exact() {
      var m2 = MU * MU, tr = m2 / 2, vr = Math.exp(m2) - 1;
      return { lam: m2 / vr, tab: [[0, MU / tr], [m2 / 4, Math.sqrt(m2 * m2 / 2 + m2 * m2 * m2 / 4) / tr],
        [0, Math.sqrt(vr - m2) / tr], [0, Math.sqrt(m2 - m2 * m2 / vr) / tr]] };
    }
    function pct(v) { return v ? +(v * 100).toFixed(2) + '%' : '0'; }
    function f2(v) { return v >= 10 ? v.toFixed(1) : v.toFixed(2); }
    function draw() {
      var o = exact(), rows = $('d2-tab').querySelectorAll('tr');
      o.tab.forEach(function (t, i) {
        var td = rows[i + 1].querySelectorAll('td');
        td[1].textContent = pct(t[0]); td[2].textContent = f2(t[1]);
      });
      o.tab.slice(0, 3).forEach(function (t, c) {
        var up = '', lo = '';
        for (var j = 0; j <= 160; j++) {
          var u = 1 + (Math.log10(NP) - 1) * j / 160, h = t[1] / Math.sqrt(Math.pow(10, u)), m = 1 + t[0], x = P.X(u).toFixed(1);
          up += (j ? 'L' : 'M') + x + ',' + P.Y(Math.min(m + h, 4.6)).toFixed(1);
          lo = 'L' + x + ',' + P.Y(Math.max(m - h, -2.6)).toFixed(1) + lo;
        }
        bands[c].setAttribute('d', up + lo + 'Z');
      });
      /* μ = 0.1 时 k2 与 k3 几乎完全重合：k3 画成虚线，空隙里露出下面的 k2；其余情形用实线 */
      lines[2].setAttribute('stroke-dasharray', MU < 0.2 ? '13 11' : 'none');
      run().forEach(function (p, c) {
        lines[c].setAttribute('d', p.map(function (q, i) {
          var y = Math.max(-2.6, Math.min(4.6, q[1]));
          return (i ? 'L' : 'M') + P.X(q[0]).toFixed(1) + ',' + P.Y(y).toFixed(1);
        }).join(''));
      });
      var note = $('d2-note');
      note.innerHTML = '表格为理论值；<span class="lm"></span>';
      if (window.katex) katex.render('\\lambda_{\\mathrm{opt}}=' + o.lam.toFixed(3), note.querySelector('.lm'));
    }
    var btns = $('d2-mu').querySelectorAll('[data-mu]');
    function setMu(m) {
      MU = m;
      btns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-mu') === m); });
      draw();
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { setMu(+b.getAttribute('data-mu')); }); });
    $('d2-re').addEventListener('click', function () { seed++; draw(); });
    var pre = /[?&]d2=([\d.]+)/.exec(location.search);
    setMu(pre ? +pre[1] : 0.1);
  })();
})();
