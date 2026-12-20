# html-ppt-scorpio

一个 [Claude Code](https://claude.com/claude-code) skill：让 AI 做出**经得起逐页审阅**的 HTML 演示文稿——课件、讲座、学术报告、组会、小组汇报、项目报告、答辩。

本仓库在 [html-ppt-scorpio](https://github.com/Scorpioyyy/html-ppt-scorpio) 的基础上附带一份完整定稿的参考课件（`examples/`），供 AI 对照质量标准。两者的 skill 内容相同，任选其一安装。

![组件示例课件的四页](docs/preview.png)

## 它解决什么问题

让 AI 做幻灯片不难，难的是做到“每一页都挑不出毛病”：字号统一、首行对齐、没有孤字、公式和文字的间距一致、图上的标注不压线、该停顿的地方先问后答、讲稿和页面一一对应、导出的 PDF 和放映效果一样。这个 skill 把一份反复打磨到定稿的课件里的标准沉淀下来，分成三层：

- **规范**（必须统一）：字号体系、颜色、间距、对齐、页面框架、中文排版、讲稿结构。写进样式表和文档。
- **积木**（自由组合）：要点、分栏、图框、公式框、设问条、回顾框、表格、卡片、交互控件……每页怎么拼由内容决定，不套版式。
- **脚本**（自动把关）：新建、静态检查、浏览器实测版面、截图、并行导出 PDF、前后版本对比。

## 特点

- **纯静态、离线可用**：1600×900 舞台等比缩放；系统字体 + 本地 KaTeX；双击 `index.html` 即可放映。
- **逐步出现**：`data-step` 分组出现，版面不跳动；全部出现后才翻页；兼容 ← → ↑ ↓、空格、翻页笔。
- **交互演示**：滑块、按钮、读数条；状态可由 URL 预设，导出 PDF 时每个关键状态一页。
- **演讲者视图**：S 键打开，当前页、下一页、讲稿、计时，两窗口同步。
- **自检**：溢出、公式撑宽、行末孤字、小于 18px 的字、内容太满把首行顶起——都能自动查出来。
- **一键换主色**：sky、blue、indigo、teal、emerald、violet、rose 或任意色值，自动生成整套配色。

## 安装

```bash
git clone https://github.com/Scorpioyyy/html-ppt-scorpio-with-case.git ~/.claude/skills/html-ppt-scorpio
```

需要 Python 3 和本机的 Chrome / Edge / Chromium；导出 PDF 还需要 `pip install pillow pypdf`。

安装后直接对 Claude 说“帮我做一份关于……的课件 / 汇报 PPT”即可。也可以手动使用脚本：

```bash
python scripts/new_deck.py my-talk --title "标题" --subtitle "从**A**到**B**" --accent teal
python scripts/audit.py my-talk
python scripts/export_pdf.py my-talk my-talk/slides.pdf
```

## 目录

```
SKILL.md              skill 入口：工作方式、必须遵守的规范、脚本与文档索引
references/           设计规范、组件、写作、动效与交互、作图、讲稿、工作流程
scripts/              new_deck / lint_deck / check_notes / audit / shot / export_pdf / pdf_diff
template/             新课件骨架；showcase.html 是组件示例课件
examples/             一份完整定稿的 45 分钟课件（含 PDF），作为质量参照
```

## 许可

MIT。`runtime.js` 与 `base.css` 改编自 [html-ppt](https://github.com/lewislulu/html-ppt-skill)（MIT），内置 [KaTeX](https://katex.org)（MIT），详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
