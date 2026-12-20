/* figs.js — 静态图。每个函数对应 index.html 里一个 <svg id="…" viewBox="0 0 宽 高">，viewBox 在 HTML 里给定。
 *
 * 约定：
 *   - 颜色用 DeckPlot.color('c1') 等读 style.css 里的变量，与图例、正文着色保持一致；一个概念全篇一种颜色。
 *   - 右栏（.split.w55）的图宽 550；整行的图按版心宽度定。字号 ≥ 18（plot.js 的刻度为 18）。
 *   - 要逐步出现的部分放进 <g data-step="k">，与正文的步骤同组。
 *   - 随机样本用 DeckPlot.rng(种子) 生成，保证每次打开都一样；几页对比同一批样本时用同一个种子、同样的坐标轴。
 *   - 数值尽量用精确值（闭式解或数值积分）；只有确实需要演示随机性时才用模拟，并在备注里写明次数。
 */
(function () {
  var K = window.DeckPlot, C = K.color;
  var F = {};

  /* 示例：两条曲线 + 填色 + 标注。复制后改 id 和内容。 */
  F['f-example'] = function (svg) {
    var P = K.create(svg, { x: [-4, 4], y: [0, 0.45], m: [56, 12, 14, 44] });
    P.axes({ xticks: [-4, -2, 0, 2, 4], yticks: [0, 0.2, 0.4], xlabel: '$x$' });
    var f = function (x) { return K.npdf(x, -0.8, 1); }, g = function (x) { return K.npdf(x, 1, 1.3); };
    P.area(f, 0, { fill: C('c1'), opacity: .18 });
    P.curve(f, { color: C('c1'), width: 3.5 });
    P.curve(g, { color: C('c2'), width: 3.5 });
    P.label(-0.8, f(-0.8), '$f$', { anchor: 'middle', dy: -14, size: 22, weight: 700, color: C('c1') });
    P.label(1, g(1), '$g$', { anchor: 'middle', dy: -14, size: 22, weight: 700, color: C('c2') });
  };

  Object.keys(F).forEach(function (id) { var s = document.getElementById(id); if (s) F[id](s); });
})();
