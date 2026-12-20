/* demos.js — 交互演示（滑块、按钮、读数条）。
 *
 * 写法约定：
 *   - 每个演示包在一个 IIFE 里，先找自己的元素，找不到就 return（删页不会报错）。
 *   - 演示状态可以由 URL 参数预设（例如 ?demo=b 等于点了按钮 b），导出 PDF 时在 <section> 上写
 *     data-pdf="demo=a | demo=b"，每个关键状态导出一页。
 *   - 动画在 ?still=1（截图）时直接跳到终点。
 *   - 交互控件不能抢翻页键：按钮点完立即失焦；滑块用 DeckUI.bindRange 绑定（拖完失焦、方向键只调滑块）。
 *   - 读数条有固定上限（满格 = CAP），超过不再变长，数字照实显示；上限在讲稿备查里写明。
 */
(function () {
  /* 按钮点完立即失焦：否则之后按空格会再次触发按钮，同时还会翻页 */
  document.querySelectorAll('.deck .btn').forEach(function (b) {
    b.addEventListener('click', function () { b.blur(); });
  });

  window.DeckUI = {
    /* 滑块：拖动结束即失焦，翻页笔与 ← → 继续用于翻页；用 Tab 选中滑块时方向键只调滑块 */
    bindRange: function (el) {
      el.addEventListener('keydown', function (e) { e.stopPropagation(); });
      el.addEventListener('change', function () { el.blur(); });
      el.addEventListener('pointerup', function () { setTimeout(function () { el.blur(); }, 0); });
    },
    /* 平滑过渡到目标值；截图模式或页面不可见时直接跳到终点 */
    animate: function (from, to, ms, onFrame) {
      if (document.documentElement.hasAttribute('data-still') || document.hidden) { onFrame(to); return; }
      var t0 = performance.now();
      (function step(t) {
        var k = Math.min(1, (t - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        onFrame(from + (to - from) * e);
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    },
    /* 读 URL 参数，例如 DeckUI.param('demo') */
    param: function (name) {
      var m = new RegExp('[?&]' + name + '=([^&#]+)').exec(location.search);
      return m ? decodeURIComponent(m[1]) : null;
    }
  };

  /* ════════════ 演示模板（复制后改名） ════════════
  (function () {
    var svg = document.getElementById('demo-plot'); if (!svg) return;
    var P = DeckPlot.create(svg, { x: [0, 1], y: [0, 1], m: [56, 12, 14, 44] });
    P.axes({ xticks: [0, 0.5, 1], yticks: [0, 0.5, 1] });
    var line = DeckPlot.el('path', { fill: 'none', stroke: DeckPlot.color('c1'), 'stroke-width': 3.5 }, P.data);
    var inp = document.getElementById('demo-a'), a = 0.5;
    function draw() { … 更新 line 的 d、读数条宽度与数字 … }
    inp.addEventListener('input', function () { a = +inp.value; draw(); });
    DeckUI.bindRange(inp);
    var pre = DeckUI.param('demo'); if (pre) a = +pre;
    draw();
  })();
  */
})();
