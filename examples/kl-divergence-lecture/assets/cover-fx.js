/* cover-fx.js — 封面右侧背景
 * 浅蓝点阵：双峰目标分布 p 的样本（点图，逐列堆叠）；
 * 橙色曲线：单峰的 q = N(μ,σ²)，在“覆盖两峰”（正向 KL 最优）与“锁定一峰”（反向 KL 最优）之间缓慢往复。
 * 只在封面可见时运行；?still=1 时画一帧静止画面。 */
(function () {
  var cv = document.getElementById('coverFx'); if (!cv) return;
  var slide = cv.closest('.slide'), ctx = cv.getContext('2d');
  var still = document.documentElement.hasAttribute('data-still');
  var W = 1600, H = 900, k = 1;
  var X0 = 0.585 * W, X1 = 0.975 * W, BASE = 0.70 * H, XMIN = -4.6, XMAX = 4.6;
  var A = 2, S = 0.7, FWD = [0, Math.sqrt(S * S + A * A)], REV = [1.98, 0.726];
  function npdf(x, m, s) { var z = (x - m) / s; return Math.exp(-0.5 * z * z) / (s * Math.sqrt(2 * Math.PI)); }
  function p(x) { return 0.5 * npdf(x, -A, S) + 0.5 * npdf(x, A, S); }
  function sx(x) { return X0 + (x - XMIN) / (XMAX - XMIN) * (X1 - X0); }
  var YS = 0.36 * H / 0.62;   /* 密度 → 像素 */

  /* 点图：每列的点数正比于 p 在该列的概率 */
  var cols = 46, dot = (X1 - X0) / cols, dots = [];
  (function () {
    var total = 330, cw = (XMAX - XMIN) / cols;
    for (var c = 0; c < cols; c++) {
      var xm = XMIN + (c + 0.5) * cw, n = Math.round(p(xm) * cw * total);
      for (var j = 0; j < n; j++) dots.push({ x: X0 + (c + 0.5) * dot, y: BASE - (j + 0.5) * dot * 0.92, j: j, n: n });
    }
  })();

  function resize() {
    var r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    k = (r.width / W) * dpr || dpr;
    cv.width = Math.round(W * k); cv.height = Math.round(H * k);
  }

  function frame(t) {
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, W, H);
    /* 基线 */
    ctx.strokeStyle = 'rgba(148,163,184,.55)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(X0 - 20, BASE + 4); ctx.lineTo(X1 + 10, BASE + 4); ctx.stroke();
    /* 点阵 */
    dots.forEach(function (d) {
      var a = 0.35 + 0.5 * (1 - d.j / Math.max(d.n, 1));
      ctx.fillStyle = 'rgba(14,165,233,' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(d.x, d.y, dot * 0.34, 0, 2 * Math.PI); ctx.fill();
    });
    /* q：在两种最优解之间往复 */
    var e = still ? 1 : 0.5 - 0.5 * Math.cos(t / 5200 * Math.PI);
    var mu = FWD[0] + (REV[0] - FWD[0]) * e, sd = FWD[1] + (REV[1] - FWD[1]) * e;
    ctx.beginPath();
    for (var i = 0; i <= 300; i++) {
      var x = XMIN + (XMAX - XMIN) * i / 300, y = BASE - npdf(x, mu, sd) * YS;
      if (i) ctx.lineTo(sx(x), y); else ctx.moveTo(sx(x), y);
    }
    ctx.lineTo(sx(XMAX), BASE); ctx.lineTo(sx(XMIN), BASE); ctx.closePath();
    ctx.fillStyle = 'rgba(249,115,22,.08)'; ctx.fill();
    ctx.beginPath();
    for (i = 0; i <= 300; i++) {
      x = XMIN + (XMAX - XMIN) * i / 300; y = BASE - npdf(x, mu, sd) * YS;
      if (i) ctx.lineTo(sx(x), y); else ctx.moveTo(sx(x), y);
    }
    ctx.strokeStyle = 'rgba(249,115,22,.9)'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.stroke();
  }

  var raf = null;
  function loop(t) { frame(t); raf = requestAnimationFrame(loop); }
  function update() {
    var on = slide.classList.contains('is-active');
    if (on && !raf && !still) raf = requestAnimationFrame(loop);
    if (!on && raf) { cancelAnimationFrame(raf); raf = null; }
  }
  resize(); frame(0);
  window.addEventListener('resize', function () { resize(); frame(performance.now()); });
  new MutationObserver(update).observe(slide, { attributes: true, attributeFilter: ['class'] });
  update();
})();
