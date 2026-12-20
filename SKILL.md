---
name: html-ppt-scorpio
description: 制作 HTML 演示文稿（16:9 静态网页幻灯片，离线可用，KaTeX 公式，逐步出现，交互演示，演讲者备注，一键导出 PDF），适用于课件、讲座、学术报告、组会、小组汇报、项目报告、答辩、讲题等一切需要“讲给别人听”的幻灯片。只要用户要做或要改 PPT、幻灯片、slides、deck、课件、讲稿、汇报材料、presentation，或者要把讲义、论文、题目、代码结果整理成可以放映的页面，就使用这个 skill，即使没有提到 HTML；修改用这个 skill 做出的演示文稿（目录里有 index.html 和 assets/runtime.js、页面是 .deck > section.slide）时也使用。
---

# html-ppt-scorpio

用纯静态 HTML 制作演示文稿：1600×900 舞台等比缩放，系统字体 + 本地 KaTeX，不依赖网络；`data-step` 逐步出现，交互演示，S 键演讲者视图；脚本负责版面自检、截图和导出 PDF。

这个 skill 的标准来自一份逐页打磨、反复修改到定稿的课件。它不追求花样，追求的是：**听众的认知负担低，每个细节经得起逐页审阅。**

## 工作方式

1. **弄清任务**：主题、听众背景、场合、时长 / 页数、日期、署名、主色。有合理默认值就直接用并说明，只问无法推断的问题。先读用户给的材料，数字和结论以材料为准。
2. **新建演示文稿**：
   ```bash
   python scripts/new_deck.py <目录> --title "标题" --subtitle "副标题" \
          --author 姓名 --affiliation "简介" --date 2026.01.01 --accent sky
   ```
   得到骨架 `index.html`、样式、绘图与交互工具，以及记录本演示文稿约定的 `CLAUDE.md`（加 `--guide AGENTS.md` 则生成 `AGENTS.md`，供 Codex 等工具读取）。
3. **分批写、分批查**：每写完一批页面就运行检查脚本并**逐张看截图**，问题当场修；同类问题全篇一起修。
4. **按反馈修改**：读一批、改一批；引号里的文字原样使用，只改提到的地方，同步平行的地方，微调幅度要小，改完截图核对再简短汇报。
5. **导出与收尾**：导出 PDF 并与上一版对比；定稿时重写备注、更新 `CLAUDE.md` 或 `AGENTS.md`、清理目录只留交付物。

详细流程、修改约定和常见问题见 [references/workflow.md](references/workflow.md)。

## 必须遵守的规范

这些是统一全篇、保证质量的底线；数值都已写进 `template/style.css`，用现成的类即可。

**版式**（详见 [design-system.md](references/design-system.md)）
- 舞台 1600×900，版心左右 80；每页首行在同一高度，内容太满就删减或收紧该页间距，**不缩字号**。
- 字号体系固定：标题 44，一级 / 二级 / 三级要点 26 / 23 / 21，图题 23，表格 22，图注 19，**最小 18**（页码除外）。同类元素全篇同一字号。
- 一个主色（由 `--accent` 一族生成）+ 一种灰字（`--ink-3`）+ 数据系列色 `--c1…--c6`；一个概念全篇一种颜色；琥珀色只用于“回顾”框。颜色写变量。
- 灰色补注统一：灰、细、比所在文字小一档（标题 44→34，标签条 24→20，表格 22→18）。
- 对齐：项目符号对齐首行中线；并列行的冒号对齐；同类标注与对象等距；留白“看上去”相等。
- 页面框架：内容页左上页眉写所属部分（主色）、右上可写灰色出处；每页页脚有页码；封面署名第二行与右下角操作提示在同一水平线。

**内容**（详见 [writing.md](references/writing.md)）
- 一页一件事；标题是短名词短语，问题放进设问条。
- 先动机后定义，推导不跳步，写明结论成立的条件，抽象结论配具体的数。
- 一行不能只剩一两个字：改写措辞，而不是缩字号或挤字距。
- 术语全篇统一；中文与西文 / 数字 / 公式之间留空格；数字与英文单位不空格（5m/s），中文单位空格（20 分钟）；全角标点。
- 幻灯片上只放给听众看的内容；给讲者看的话、页码引用、推导细节、数字来历放进备注。
- 结论有分寸：证据有正有反时说清条件，但给出判断。

**动效与交互**（详见 [reveal-and-interaction.md](references/reveal-and-interaction.md)）
- 只在帮助理解时使用：先问后答、逐层搭建、先结论后展开。不炫技，不为动而动。
- 逐步出现只隐藏不移除，版面在第一步就定好；全部出现后才翻页。
- 交互演示提供代表性状态的按钮、读数条有固定上限、状态可由 URL 预设并用 `data-pdf` 导出；控件不抢翻页键；动画中的标注连续移动、不跳变。

**图**（详见 [figures.md](references/figures.md)）
- 图题写“看什么”；图上的颜色、标注与正文一致；标注不压线、不重叠；文字 ≥ 18。
- 数值优先精确计算；随机样本固定种子，跨页对比用同一批样本和同一坐标轴；有意夸大的示意在备注说明并保留真实数值。

**讲稿**（详见 [speaker-notes.md](references/speaker-notes.md)）
- 每页都有备注，结构固定：时间与点击数 → 要点 → 讲稿（“▶ 第 k 下”与步骤对应）→ 过渡 → 备查。口语化，公式写 Unicode。

**检查**：`lint_deck.py`、`check_notes.py`、`audit.py` 无必须修的问题，并且每一页（含中间步骤和交互状态）都看过截图。

## 留给你发挥的部分

规范只管“同类元素长得一样”，不管“每页长什么样”。页面布局、用不用分栏、放什么图、哪些内容做成表格或卡片、总结页做成什么形式、封面动画画什么——都应由当前内容决定，在同一份演示文稿里也要随内容变化。[components.md](references/components.md) 里的组件是积木，不是模板；没有合适的积木就在 `style.css` 末尾新增，沿用同样的变量、字号档位和间距。

## 脚本

全部在 `scripts/`，只依赖 Python 标准库（导出和对比 PDF 需要 Pillow、pypdf）和本机的 Chrome / Edge / Chromium。临时文件放在系统临时目录，用完即删。

| 脚本 | 作用 |
|---|---|
| `new_deck.py <目录> …` | 新建演示文稿；`--recolor <目录> --accent teal` 只换主色 |
| `lint_deck.py <演示文稿>` | 静态检查：结构、步骤编号、内联字号、写死的颜色、中文排版、上屏的讲者用语 |
| `check_notes.py <演示文稿>` | 备注结构、▶ 标记与步骤一致、页码引用、总时长 |
| `audit.py <演示文稿> [--dbg N]` | 浏览器实测：纵向溢出、横向撑出、孤字、小字号、首行被顶起、正文偏空 |
| `shot.py <演示文稿> 3 5 [--step k] [--q 参数] [all]` | 截图到临时目录；`--clean` 清除 |
| `export_pdf.py <演示文稿> <输出.pdf> [--author] [--steps]` | 并行截图导出 PDF；`data-pdf` 声明的交互状态各占一页 |
| `pdf_diff.py 旧.pdf 新.pdf` | 列出画面有变化的页 |

## 参考文件

| 文件 | 什么时候读 |
|---|---|
| [references/workflow.md](references/workflow.md) | 开工前；接到修改意见时；导出和收尾时 |
| [references/design-system.md](references/design-system.md) | 调整版面、间距、颜色、对齐之前 |
| [references/components.md](references/components.md) | 写页面时查组件写法 |
| [references/writing.md](references/writing.md) | 规划结构、写每页内容时 |
| [references/reveal-and-interaction.md](references/reveal-and-interaction.md) | 设计逐步出现、交互演示、封面动画时 |
| [references/figures.md](references/figures.md) | 画图时（含 `DeckPlot` API） |
| [references/speaker-notes.md](references/speaker-notes.md) | 写或重写备注时 |

## 参考课件

[examples/kl-divergence-lecture/](examples/kl-divergence-lecture/) 是一份完整定稿的 45 分钟课件（KL 散度专题课，33 页，含 2 个交互演示和完整讲稿）。这个 skill 的规范都提炼自它。拿不准某个细节该做到什么程度——信息密度、推导的详略、讲稿怎么写、图怎么标注——就打开它对照。它展示的是质量标准，不是版式样板；它的类名与模板略有不同，对照表见该目录的 README。

## 目录结构

```
html-ppt-scorpio/
├── SKILL.md
├── references/          规范与写法（按需读取）
├── scripts/             新建、检查、截图、导出
├── template/            new_deck.py 复制的骨架
│   ├── index.html  style.css  CLAUDE.md（可改名为 AGENTS.md）
│   └── assets/          runtime、主题、绘图、交互、自检、KaTeX
└── examples/            参考课件及其 PDF
```
