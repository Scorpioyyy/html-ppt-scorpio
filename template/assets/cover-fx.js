/* cover-fx.js — 封面右侧的背景动画（canvas，左半边被白色渐变盖住）。
 *
 * 默认画的是一团散点和一条缓慢摆动的回归线，只是占位。最好换成能预告主题的画面：
 * 讲到后面揭晓它的含义（例如两种解在动画里来回切换），在封面讲稿里提一句“先留个悬念”。
 * 要求：
 *   - 动作慢、连贯、首尾相接，不出现跳变；画面要讲得通（不要出现逻辑上不可能的状态）。
 *   - 只在封面可见时运行；?still=1 时画一帧有代表性的静止画面（导出 PDF 的封面就是这一帧）。
 *   - 画面占右侧约 40% 的宽度，主体在竖直方向居中略低，颜色用主色和 --c2。
 */
(function () {
  var cv = document.getElementById('coverFx'); if (!cv) return;
  var slide = cv.closest('.slide'), ctx = cv.getContext('2d');
  var still = document.documentElement.hasAttribute('data-still');
  var C = window.DeckPlot ? DeckPlot.color : function () { return '#0EA5E9'; };
  var W = 1600, H = 900, k = 1;
  var X0 = 0.60 * W, X1 = 0.92 * W, Y0 = 0.68 * H, Y1 = 0.34 * H;
  var R = window.DeckPlot ? DeckPlot.rng(5) : { u: Math.random, n: function () { return Math.random() * 2 - 1; } };
  var pts = [];
  for (var i = 0; i < 70; i++) { var x = R.u(); pts.push([x, 0.15 + 0.7 * x + 0.12 * R.n()]); }
  function sx(x) { return X0 + x * (X1 - X0); }
  function sy(y) { return Y0 + y * (Y1 - Y0); }
  function resize() {
    var r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    k = (r.width / W) * dpr || dpr;
    cv.width = Math.round(W * k); cv.height = Math.round(H * k);
  }
  function frame(t) {
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, W, H);
    var e = still ? 0.5 : 0.5 - 0.5 * Math.cos(t / 6000 * Math.PI);
    var b = 0.45 + 0.5 * (e - 0.5), a = 0.5 - b * 0.5;   /* 直线绕中心缓慢转动 */
    pts.forEach(function (p) {
      ctx.beginPath(); ctx.arc(sx(p[0]), sy(p[1]), 7, 0, 2 * Math.PI);
      ctx.globalAlpha = .55; ctx.fillStyle = C('accent'); ctx.fill(); ctx.globalAlpha = 1;
    });
    ctx.beginPath(); ctx.moveTo(sx(-0.03), sy(a - 0.03 * b)); ctx.lineTo(sx(1.03), sy(a + 1.03 * b));
    ctx.strokeStyle = C('c2'); ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.stroke();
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
