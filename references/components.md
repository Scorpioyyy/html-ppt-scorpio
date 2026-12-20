# 组件目录

这是一套**积木**，不是页面模板。每种积木的字号、颜色、间距已经定好（见 design-system.md），拼成什么样的页面由内容决定：同一份课件里各页的布局应当随内容变化，不同课件之间更不必长得一样。现有积木不合适时，可以在课件 `style.css` 末尾新增组件——沿用同样的变量、字号档位和间距，它就和其余部分浑然一体。

`template/showcase.html`（15 页的组件示例课件）演示了每种积木的一种用法，下表给出页码，可用 `python scripts/shot.py template/showcase.html <页码>` 查看。把它当作写法参考，而不是版式样板。

## 目录
1. 页面骨架
2. 文字：要点、补注、对齐
3. 分栏
4. 图框与图例
5. 公式
6. 设问条、标签条、结论条、回顾框
7. 表格
8. 特殊页：封面、目录、章节页、总结页、例题
9. 交互控件

| 组件 | 示例页 |
|---|---|
| 封面 | 1 |
| 速览页：核心公式框 + 左文右图 | 2 |
| 目录 | 3 |
| 章节页 | 4 |
| 要点 + 图，逐步出现（图内曲线随步骤出现） | 5 |
| 设问条 + 要点 + 表格 + 图注 | 6 |
| 三卡片（多视角） | 7 |
| 回顾框 + 标签条 | 9 |
| 例题题面 + 页眉右侧出处 | 10 |
| 例题解答：设问条小问编号 + 推导 + 图 | 11 |
| 交互演示：滑块、按钮、读数条，导出多页 | 12 |
| 表格对比 + 系数路径图 + 结论条 | 13 |
| 总结：链条 + 三卡片 + 标签条 + 参考文献 | 14 |
| 附录 | 15 |

---

## 1. 页面骨架

```html
<section class="slide" data-title="总览与演讲者视图里显示的短标题">
  <div class="deck-header"><span>第一部分 · 部分名</span><span></span></div>
  <h2 class="slide-title">页面标题<span class="sub">（复习）</span></h2>
  <div class="slide-body">
    … 正文块，自上而下 …
  </div>
  <div class="deck-footer"><span></span><span class="slide-number"></span></div>
  <div class="notes"> … 讲稿，见 speaker-notes.md … </div>
</section>
```

- `data-title` 与可见标题一致或是它的简写（不要带编号）；总览（O 键）和演讲者视图用它。
- `slide-body` 修饰：`.tight`（内容多）、`.roomy`（内容少）；单页微调再加一个专属类名。
- 交互页需要导出多个状态：`<section … data-pdf="demo=a | demo=b">`；不导出：`data-pdf="skip"`。

## 2. 文字

```html
<ul class="b1">
  <li><b>关键词</b>：一句话
    <div class="eqd">$$行间公式$$</div>
    <ul class="b2"><li>二级要点</li>
      <ul class="b3"><li>三级旁注（灰色小字，少用）</li></ul></ul></li>
</ul>
```

- 一级要点的固定写法是“**粗体关键词**：一句话”。关键词 2–6 个字，同一列表里词性一致（含义 / 性质 / 用途；设定 / 估计量 / 无偏 / 方差小）。
- `ul.b1.snug` / `.tight`：条目多时收紧间距。
- 行内灰色补注：`<span class="dimr">（反向）</span>`；标签条里：`<small class="dimr">…</small>`；表格里：`<small>…</small>`。
- 关键词着主色：`<b class="k">`（全篇少用）；数据系列着色：`<span class="c1">`。
- 冒号对齐：`<span class="lw" style="--lw:7.9em">监督微调（SFT）</span>：…`。
- 普通说明段落：`<p class="note">`（20px 灰色）。

## 3. 分栏

```html
<div class="split w55">            <!-- 左 1.32 : 右 1，右栏约 550 宽，最常用 -->
  <div class="col"> 文字 </div>
  <div class="col"> 图 / 表 / 框 </div>
</div>
```

- 其他比例：`.split`（1:1）、`.w6`（1.35:1）、`.w4`（1:1.35）。需要精确宽度时直接写 `style="grid-template-columns:minmax(0,1fr) 640px; gap:40px"`。
- 文字在左、图在右；表格、公式框在上、文字在下时间距自动 +12。
- `.two`：两个等宽块并排（例如总结页的两条标签条）。

## 4. 图框与图例

```html
<div class="fig">                  <!-- .fig.tight：内容多时收紧 -->
  <h5>图题：说明要看什么，$公式$ 可以</h5>
  <svg id="f-xxx" viewBox="0 0 550 300"></svg>
  <div class="legend">
    <span><i style="background:var(--c1)"></i>$p$</span>
    <span><i class="dash" style="color:#64748B"></i>真值</span>
    <span><i class="band" style="background:#CBD5E1"></i><span>色带：± 1 个标准差</span></span>
  </div>
  <p class="fig-cap">图注：一句话的读图结论或数据来源</p>
</div>
```

- 图由 `assets/figs.js` 按 id 绘制，见 figures.md。图框里也可以放 `<table class="t">`、`<img>`。
- 图题写“看什么”，不写“图：/ 演示：/ 例：”之类的前缀。
- 图例里有公式时，把文字再包一层 `<span>`，免得 flex 把公式和文字拆开。

## 5. 公式

| 写法 | 用途 |
|---|---|
| `<div class="eq lg acc-eq">$…$<span class="lbl">一行补注</span></div>` | 一页的核心公式（浅主色框，30px） |
| `<div class="eq acc-eq"><span class="lbl">结论</span>$…$</div>` | 结论公式框（27px），`.lbl` 在上 |
| `<div class="eq">…</div>`、`.eq.sm`、`.eq.left` | 普通公式框 / 小号 / 左对齐 |
| `<div class="eqd">$$…$$</div>` | 要点里的行间公式（无框，25px，上 14 下 12） |

- 公式里的中文用 `\text{…}`；多行推导用 `aligned`，等号对齐。
- 页内公式过宽（WIDE）时：先改写或拆行，再考虑该处 `style="font-size:24px"`（不低于 22）。
- 常用宏在 `index.html` 的 `renderMathInElement` 里定义（`\E`、`\Var`、`\Cov`、`\argmin`），本课件新增的记号也放在那里，全篇写法统一。

## 6. 设问条、标签条、结论条、回顾框

```html
<div class="ask"><p class="q"><span class="qn">(2)</span>问题本身？</p></div>

<div class="rule"><span class="rk">难点一</span><span>一句话<br><small class="dimr">补注</small></span></div>
<div class="rule line"><span class="rk">思考</span><span>留给后面回答的问题：为什么还要乘 $w$ ？</span></div>

<div class="keyline" style="text-align:center">一句要记住的话，<b>关键词</b>着主色</div>

<div class="recall">              <!-- .recall.slim：只有两行时 -->
  <h6><span class="rc">回顾</span>之前讲过的方法名</h6>
  <div class="eqd">$$用当前页的记号重写$$</div>
  <p>关键条件或结论</p>
</div>
```

- 设问条放在页面开头，提出这页要回答的问题；例题页用 `.qn` 放小问编号。
- 标签条的标签 2–5 个字：设定 / 难点 / 思考 / 提示 / 结论 / 一个公式。“思考”放在页末，答案在后面某页揭晓（备注里写明在哪页）。
- 回顾框只用于“之前讲过 / 学过”的内容，琥珀色；用当前页的记号写，让听众不必换算。

## 7. 表格

```html
<table class="t sm">                       <!-- .sm 小一号，.sm.slim 行更矮 -->
  <tr><th style="width:30%">方法</th><th>估计量</th><th>无偏</th></tr>
  <tr><td class="l">左对齐的文字<small>（补注）</small></td><td class="num">1.87</td><td class="up">是</td></tr>
  <tr class="hl"> … 推荐行（主色底）</tr>
  <tr class="em"> … 最好的一行（绿底）</tr>
</table>
```

- 列类：`.lab`（行标签列）、`.l`（左对齐）、`.num`（等宽数字）、`.up` / `.dn`（是 / 否着色）、`.mono`（码字）。
- 列宽用 `th` 的 `style="width:…"` 分配；最后一列留一点余量，不要挤满。
- 同一列的小数位数一致；数值尽量是精确值。
- 表格下方的合计行：`<div class="sumline"><span>说明</span><b>数值</b></div>`。
- 逐列 / 逐格出现：给单元格加 `data-step`，未出现的格子连边框一起隐藏。

## 8. 特殊页

封面和章节页的结构是固定的（锚点和对齐见 design-system.md），直接复制 `template/index.html`。其余是可选的积木：

- 目录 `.toc-row`：编号、名称 + 一句说明、要点标签；与章节页 `.sec-list` 同步。
- 链条 `.chain` + `.chain-box`（`.em` 为终点）：表达“一步步推出来”的主线，可用于引言或总结。
- 卡片 `.cards3` + `.card3`：并列的几个视角或几类要点，卡片头 `h4` 里可放一个主色小标签 `<small>`。
- 例题：左 `.col.prob`（`<p><b>设定</b>　…</p>` + `ol.qs` 小问），右放图；页眉右侧灰色写出处。
- 参考文献 `.ref`：放在总结页或相关页的底部。

## 9. 交互控件

```html
<div class="demo-ctl">
  <label>均值 $\mu$</label><input type="range" id="d-mu" min="-4" max="4" step="0.02" value="0"><output id="d-mu-o"></output>
</div>
<div class="meter">
  <span class="nm">正向</span><span class="bar"><i id="d-b1" style="background:var(--c1)"></i></span><span class="v" id="d-v1"></span>
</div>
<div class="btns" style="justify-content:center">
  <button class="btn" id="d-a">状态 A</button><button class="btn" id="d-b">状态 B</button>
  <button class="btn ghost" id="d-re">重新抽样</button>
</div>
```

- `.btn.on` 表示当前选中；`.btns.fill` 让按钮撑满整栏。
- 行为约定（失焦、URL 预设、读数条上限、导出多页）见 reveal-and-interaction.md。
