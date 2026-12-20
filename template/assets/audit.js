/* audit.js — 制作期自检，正常放映不会触发（scripts/audit.py 调用）。
 * ?audit=1：逐页检查，结果写进 document.title，并以 JSON 写入 <script id="audit-result">：
 *   OVER   纵向溢出（px）                      —— 必须为空
 *   WIDE   公式、表格等横向撑出所在的栏（px）    —— 必须为空
 *   ORPHAN 段落最后一行只剩一两个字（孤字）     —— 必须为空：改写措辞，不要缩字号或挤字距
 *   SMALL  正文文字小于 18px                    —— 必须为空（页码除外）
 *   PUSHED 内容太满，首行被顶上去（标准 28px）  —— 应为空：收紧该页间距或删减内容
 *   THIN   正文高度不足版心的 75%（仅供参考，章节页、总结页等可以较空）
 * ?audit=1&dbg=N：另外输出第 N 页正文各子元素的布局尺寸。
 * 舞台做了 transform:scale：尺寸统一换算成设计像素。 */
(function () {
  if (!/[?&]audit=1/.test(location.search)) return;
  function run() {
    var deck = document.querySelector('.deck');
    var k = deck.getBoundingClientRect().width / 1600 || 1;
    var slides = document.querySelectorAll('.deck > .slide');
    var R = { over: [], wide: [], orphan: [], small: [], pushed: [], thin: [] };

    var BLOCK_SEL = 'li, p, td, th, h5, h6, .rule > span:not(.rk), .keyline, .chain-box .d, .eq .lbl, .toc-name span';
    function isInline(n) {
      if (n.nodeType === 3) return true;
      if (n.nodeType !== 1) return false;
      var d = getComputedStyle(n).display;
      return d === 'inline' || d === 'inline-block' || d === 'inline-flex';
    }
    /* 把同一行的矩形合并成行（按纵向重叠），返回各行的范围 */
    function lines(rects) {
      var rs = Array.prototype.filter.call(rects, function (r) { return r.width > 0.5 && r.height > 0.5; })
        .sort(function (a, b) { return a.top - b.top; });
      var out = [];
      rs.forEach(function (r) {
        var L = out[out.length - 1];
        if (L && Math.min(L.bottom, r.bottom) - Math.max(L.top, r.top) > 0.5 * Math.min(L.bottom - L.top, r.height)) {
          L.left = Math.min(L.left, r.left); L.right = Math.max(L.right, r.right);
          L.top = Math.min(L.top, r.top); L.bottom = Math.max(L.bottom, r.bottom);
        } else out.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
      });
      return out;
    }
    function checkOrphans(s, n) {
      s.querySelectorAll(BLOCK_SEL).forEach(function (el) {
        if (el.closest('.notes, svg, .katex-display')) return;
        var fs = parseFloat(getComputedStyle(el).fontSize) || 20;
        var run = [];
        /* 公式（分式、上下标）内部有很多小矩形：整个公式只取一个外框，免得被当成单独的一行 */
        function rectsOf(node, acc) {
          if (node.nodeType === 3) {
            var r = document.createRange(); r.selectNodeContents(node);
            Array.prototype.push.apply(acc, r.getClientRects());
          } else if (node.nodeType === 1) {
            if (node.classList.contains('katex')) acc.push(node.getBoundingClientRect());
            else if (node.querySelector('.katex')) Array.prototype.forEach.call(node.childNodes, function (c) { rectsOf(c, acc); });
            else Array.prototype.push.apply(acc, node.getClientRects());
          }
          return acc;
        }
        function flush() {
          if (!run.length) return;
          var acc = [];
          run.forEach(function (c) { rectsOf(c, acc); });
          var ls = lines(acc);
          run = [];
          if (ls.length < 2) return;
          var last = ls[ls.length - 1], w = (last.right - last.left) / k;
          if (w < 2.6 * fs) {   /* 末行不足约两个半字宽 */
            var txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
            R.orphan.push(n + ':…' + txt.slice(-10));
          }
        }
        Array.prototype.forEach.call(el.childNodes, function (c) {
          if (c.nodeName === 'BR') flush();          /* 手动换行：前后各算一段 */
          else if (isInline(c)) run.push(c); else flush();
        });
        flush();
      });
    }
    function checkSmall(s, n) {
      var seen = {};
      var tw = document.createTreeWalker(s, NodeFilter.SHOW_TEXT, null), t;
      while ((t = tw.nextNode())) {
        if (!t.nodeValue.trim()) continue;
        var p = t.parentElement;
        if (!p || p.closest('.notes, .katex, .deck-footer, svg, script, style')) continue;
        var cs = getComputedStyle(p);
        if (cs.display === 'none') continue;
        var fs = parseFloat(cs.fontSize);
        if (fs < 17.5 && !seen[fs]) { seen[fs] = 1; R.small.push(n + ':' + fs + 'px「' + t.nodeValue.trim().slice(0, 8) + '」'); }
      }
      s.querySelectorAll('svg text').forEach(function (el) {
        var fs = parseFloat(getComputedStyle(el).fontSize);
        if (fs < 17.5 && !seen['svg' + fs]) { seen['svg' + fs] = 1; R.small.push(n + ':svg ' + fs + 'px「' + (el.textContent || '').slice(0, 8) + '」'); }
      });
    }

    slides.forEach(function (s, i) {
      var n = i + 1;
      var special = s.matches('.slide--cover, .slide--section, .slide--end');
      var prev = s.className;
      s.classList.add('is-active'); s.style.visibility = 'hidden';
      /* 逐步出现的元素全部按“已出现”检查 */
      var hidden = s.querySelectorAll('[data-step]:not(.step-on)');
      hidden.forEach(function (e) { e.classList.add('step-on'); });

      if (!special) {
        var o = s.scrollHeight - s.clientHeight, body = s.querySelector('.slide-body');
        if (body) {
          o = Math.max(o, body.scrollHeight - body.clientHeight);
          var kids = body.children;
          if (kids.length && body.clientHeight) {
            var first = kids[0], last = kids[kids.length - 1];
            var fill = ((last.offsetTop + last.offsetHeight) - first.offsetTop) / body.clientHeight;
            if (o <= 2 && fill < 0.75) R.thin.push(n + ':' + Math.round(fill * 100));
            var top = first.offsetTop - body.offsetTop;
            if (top < 27) R.pushed.push(n + ':' + Math.round(top));
          }
          body.querySelectorAll('.split > .col').forEach(function (c) {
            var d = (c.offsetTop + c.offsetHeight) - (body.offsetTop + body.clientHeight);
            if (d > 2) o = Math.max(o, d);
          });
        }
        if (o > 2) R.over.push(n + ':' + o);
        var wmax = 0;
        s.querySelectorAll('.split > .col, ul.b1, .fig, .eq, .recall, .rule, .keyline, .card3, .slide-body').forEach(function (el) {
          wmax = Math.max(wmax, el.scrollWidth - el.clientWidth);
        });
        if (wmax > 2) R.wide.push(n + ':' + wmax);
      }
      checkOrphans(s, n);
      checkSmall(s, n);

      hidden.forEach(function (e) { e.classList.remove('step-on'); });
      s.style.visibility = ''; s.className = prev;
    });

    document.title = 'OVER[' + R.over.join(' ') + '] WIDE[' + R.wide.join(' ') + '] ORPHAN[' + R.orphan.join(' ') +
      '] SMALL[' + R.small.join(' ') + '] PUSHED[' + R.pushed.join(' ') + '] THIN[' + R.thin.join(' ') + ']';
    var dm = /[?&]dbg=(\d+)/.exec(location.search);
    if (dm) {
      var ds = slides[+dm[1] - 1], db = ds && ds.querySelector('.slide-body');
      if (db) {
        ds.classList.add('is-active');
        var parts = ['body ch=' + db.clientHeight + ' sh=' + db.scrollHeight];
        Array.prototype.forEach.call(db.children, function (c) {
          parts.push((c.className || c.tagName) + ' t=' + (c.offsetTop - db.offsetTop) + ' h=' + c.offsetHeight);
        });
        R.dbg = parts;
      }
    }
    var out = document.createElement('script');
    out.type = 'application/json'; out.id = 'audit-result';
    out.textContent = JSON.stringify(R);
    document.body.appendChild(out);
  }
  /* 等公式和图都画完再量 */
  if (document.readyState === 'complete') setTimeout(run, 300);
  else window.addEventListener('load', function () { setTimeout(run, 300); });
})();
