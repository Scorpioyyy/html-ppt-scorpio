"""静态规范检查（不需要浏览器）：结构、逐步出现、字号、配色、中文排版。

用法：
  python lint_deck.py <演示文稿>

✗ 为必须修的问题，! 为提醒（逐条看一眼，确属有意为之可以保留）。
排版检查只看幻灯片上的文字，不看备注；$…$ 公式内部不检查。
"""
import re
import sys

from _browser import deck_file, slides, split_notes, utf8_stdout

CJK = r"一-鿿"


def visible_text(h):
    h = re.sub(r"<script.*?</script>|<style.*?</style>|<svg.*?</svg>", " ", h, flags=re.S)
    h = re.sub(r"\$\$.*?\$\$", " ∎ ", h, flags=re.S)           # 行间公式
    h = re.sub(r"\$[^$]+\$", "∎", h)                          # 行内公式记作一个符号
    h = re.sub(r"<br\s*/?>", "\n", h)
    h = re.sub(r"</?(?:b|em|strong|small|sub|sup)\b[^>]*>", "", h)   # 行内标签：前后文字相连
    h = re.sub(r"<[^>]+>", "\x01", h)                                 # 其余标签：视为分隔
    return h.replace("&nbsp;", " ").replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&")


def main():
    utf8_stdout()
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    deck = deck_file(sys.argv[1])
    html = deck.read_text(encoding="utf-8")
    err, warn = [], []
    for s in slides(html):
        n, cls = s["n"], s["cls"]
        page, note = split_notes(s["html"])
        special = "slide--cover" in cls or "slide--section" in cls
        where = f"第 {n} 页「{s['title']}」"
        if not s["title"]:
            err.append(f"{where}：<section> 缺少 data-title（总览和演讲者视图用它）")
        if note is None:
            err.append(f"{where}：没有 <div class=\"notes\">")
        if "slide--cover" not in cls and 'class="slide-number"' not in page:
            err.append(f"{where}：缺少页脚页码 <div class=\"deck-footer\"><span></span><span class=\"slide-number\"></span></div>")
        if not special and 'class="slide-title"' not in page:
            warn.append(f"{where}：没有 .slide-title")
        if not special and 'class="slide-body' not in page:
            warn.append(f"{where}：正文没有包在 .slide-body 里，版心和自检都依赖它")
        steps = sorted({float(x) for x in re.findall(r'data-step="([\d.]+)"', page)})
        if steps and steps != [float(i) for i in range(1, len(steps) + 1)]:
            warn.append(f"{where}：data-step 不是 1、2、3… 连续整数：{steps}")
        for m in re.finditer(r"font-size:\s*(\d+(?:\.\d+)?)px", page):
            if float(m.group(1)) < 18:
                err.append(f"{where}：内联字号 {m.group(1)}px < 18px")
        hexes = set(re.findall(r'style="[^"]*?(#[0-9A-Fa-f]{3,6})\b', page))
        if hexes:
            warn.append(f"{where}：内联样式里写死了颜色 {' '.join(sorted(hexes))}，优先用 var(--c1…) / var(--ink-3) 等变量")
        for h5 in re.findall(r"<h5>(.*?)</h5>", page, flags=re.S):
            if re.match(r"\s*(演示|例|图|示意)\s*[:：]", visible_text(h5)):
                err.append(f"{where}：图题以“演示：/例：/图：”开头，删掉前缀")
        t = visible_text(page)
        for m in re.finditer(rf"[{CJK}][A-Za-z0-9∎]|[A-Za-z0-9∎][{CJK}]", t):
            ctx = t[max(0, m.start() - 6): m.end() + 6].replace("\n", " ")
            warn.append(f"{where}：中文与西文 / 数字 / 公式之间缺空格「{ctx.strip()}」")
        for m in re.finditer(r"\d\s+(?:m|km|cm|mm|s|ms|kg|g|MB|GB|KB|TB|Hz|kHz|MHz|GHz|px|dB|W|kW|V|A)(?![A-Za-z])", t):
            warn.append(f"{where}：数字与英文单位之间不空格「{m.group(0)}」（中文单位保留空格，如 20 分钟）")
        for m in re.finditer(rf"[{CJK}][,;:?!]|[,;:?!][{CJK}]", t):
            warn.append(f"{where}：中文语境用全角标点「{t[max(0, m.start() - 4): m.end() + 4].strip()}」")
        for m in re.finditer(rf"\([^()]*[{CJK}][^()]*\)", t):
            warn.append(f"{where}：含中文的括号用全角（）「{m.group(0)}」")
        if re.search(r"\bp\.\s?\d+|第\s*\d+\s*页", t):
            warn.append(f"{where}：幻灯片上出现了页码引用（p.42 / 第 N 页），一般放进备注")
        if re.search(r"演讲者|讲者提示|此处可以|这一页(展示|介绍)", t):
            err.append(f"{where}：幻灯片上出现了给讲者看的话，移到备注")
    # 去重并输出
    seen = set()
    for tag, items in (("✗", err), ("!", warn)):
        for x in items:
            if x not in seen:
                seen.add(x)
                print(tag, x)
    print(f"共 {len(err)} 个必须修的问题，{len(warn)} 条提醒")
    sys.exit(1 if err else 0)


if __name__ == "__main__":
    main()
