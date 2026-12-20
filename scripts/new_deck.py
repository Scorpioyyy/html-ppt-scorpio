"""新建演示文稿：复制模板，填好标题、署名、日期，并按主色生成一族配色。

用法：
  python new_deck.py <新目录> --title "标题" [--subtitle "副标题"]
                     [--author 姓名] [--affiliation "简介"] [--date 2026.01.01]
                     [--accent sky|blue|indigo|teal|emerald|violet|rose|amber|#RRGGBB] [--logo logo.png]
                     [--short 页眉用的短标题] [--guide CLAUDE.md|AGENTS.md]

- 副标题里 **…** 会变成主色加粗（<b>）。
- 未给的信息保留占位文字（作者姓名 / 简介 / YYYY.MM.DD / LOGO 占位图），之后直接改 index.html。
- 目录里的说明文件默认叫 CLAUDE.md（Claude Code 读取）；--guide AGENTS.md 改为 AGENTS.md（Codex 等工具读取）。
- 只改主色：python new_deck.py --recolor <已有演示文稿目录> --accent teal
目标目录必须不存在或为空。
"""
import argparse
import re
import shutil
import sys
from pathlib import Path

from _browser import utf8_stdout

TEMPLATE = Path(__file__).resolve().parent.parent / "template"

# 50 / 100 / 200 / 300 / 400 / 500 / 600 / 700（Tailwind 调色板）
PRESETS = {
    "sky":     ["#F0F9FF", "#E0F2FE", "#BAE6FD", "#7DD3FC", "#38BDF8", "#0EA5E9", "#0284C7", "#0369A1"],
    "blue":    ["#EFF6FF", "#DBEAFE", "#BFDBFE", "#93C5FD", "#60A5FA", "#3B82F6", "#2563EB", "#1D4ED8"],
    "indigo":  ["#EEF2FF", "#E0E7FF", "#C7D2FE", "#A5B4FC", "#818CF8", "#6366F1", "#4F46E5", "#4338CA"],
    "teal":    ["#F0FDFA", "#CCFBF1", "#99F6E4", "#5EEAD4", "#2DD4BF", "#14B8A6", "#0D9488", "#0F766E"],
    "emerald": ["#ECFDF5", "#D1FAE5", "#A7F3D0", "#6EE7B7", "#34D399", "#10B981", "#059669", "#047857"],
    "violet":  ["#F5F3FF", "#EDE9FE", "#DDD6FE", "#C4B5FD", "#A78BFA", "#8B5CF6", "#7C3AED", "#6D28D9"],
    "rose":    ["#FFF1F2", "#FFE4E6", "#FECDD3", "#FDA4AF", "#FB7185", "#F43F5E", "#E11D48", "#BE123C"],
    "amber":   ["#FFFBEB", "#FEF3C7", "#FDE68A", "#FCD34D", "#FBBF24", "#F59E0B", "#D97706", "#B45309"],
}
# 偏浅的主色，文字版取 700 才够深
INK700 = {"teal", "emerald", "amber"}


def mix(hex_a, hex_b, t):
    a = [int(hex_a[i:i + 2], 16) for i in (1, 3, 5)]
    b = [int(hex_b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02X}" for x, y in zip(a, b))


def palette(accent):
    if accent in PRESETS:
        p = PRESETS[accent]
        return accent, p, p[7] if accent in INK700 else p[6]
    if not re.fullmatch(r"#[0-9A-Fa-f]{6}", accent):
        sys.exit(f"主色应为预设名（{'/'.join(PRESETS)}）或 #RRGGBB")
    c = accent.upper()
    p = [mix(c, "#FFFFFF", t) for t in (0.94, 0.86, 0.70, 0.50, 0.25)] + [c, mix(c, "#000000", 0.15), mix(c, "#000000", 0.30)]
    return c, p, p[6]


def accent_block(accent):
    name, p, ink = palette(accent)
    return (f"  /* ACCENT-BEGIN（preset: {name}） */\n"
            f"  --accent:{p[5]};        /* 主色：色条、编号、进度条、按钮等大面积元素 */\n"
            f"  --accent-ink:{ink};    /* 主色的文字版：小字号文字用，保证投影下的对比度 */\n"
            f"  --accent-2:{p[4]};      /* 次一级：章节页圆点、链条箭头 */\n"
            f"  --accent-3:{p[3]};      /* 再次一级：链条框描边 */\n"
            f"  --accent-line:{p[2]};   /* 浅色框（公式框、结论条）的描边 */\n"
            f"  --accent-soft:{p[1]};\n"
            f"  --accent-bg:{p[0]};     /* 浅色框底色、表格高亮行 */\n"
            f"  /* ACCENT-END */")


def recolor(deck_dir, accent):
    f = Path(deck_dir) / "assets" / "theme.css"
    s = f.read_text(encoding="utf-8")
    s2 = re.sub(r"  /\* ACCENT-BEGIN.*?ACCENT-END \*/", lambda m: accent_block(accent), s, flags=re.S)
    if s2 == s and "ACCENT-BEGIN" not in s:
        sys.exit(f"{f} 里没有 ACCENT-BEGIN / ACCENT-END 标记")
    f.write_text(s2, encoding="utf-8", newline="\n")
    if accent == "amber":
        print("提醒：琥珀色是“回顾”框的专用色，用作主色会和回顾框混淆。")


def main():
    utf8_stdout()
    ap = argparse.ArgumentParser()
    ap.add_argument("out", nargs="?")
    ap.add_argument("--title", default="演示文稿标题")
    ap.add_argument("--subtitle", default="副标题：一句话说明讲什么")
    ap.add_argument("--short", help="页眉、总览里用的短标题，默认同标题")
    ap.add_argument("--author", default="作者姓名")
    ap.add_argument("--affiliation", default="简介 简介", help="署名第二行（单位、专业、身份等）")
    ap.add_argument("--date", default="YYYY.MM.DD")
    ap.add_argument("--accent", default="sky")
    ap.add_argument("--logo", help="封面左上角 logo 图片（高 108px 显示）")
    ap.add_argument("--guide", default="CLAUDE.md", choices=["CLAUDE.md", "AGENTS.md"], help="演示文稿目录里说明文件的名字")
    ap.add_argument("--recolor", metavar="DECK", help="只给已有演示文稿换主色")
    a = ap.parse_args()
    if a.recolor:
        recolor(a.recolor, a.accent)
        print("已更新", Path(a.recolor) / "assets" / "theme.css")
        return
    if not a.out:
        sys.exit(__doc__)
    out = Path(a.out).resolve()
    if out.exists() and any(out.iterdir()):
        sys.exit(f"目录非空：{out}")
    shutil.copytree(TEMPLATE, out, dirs_exist_ok=True, ignore=shutil.ignore_patterns("__pycache__"))
    sub = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", a.subtitle)
    rep = {"{{TITLE}}": a.title, "{{SUBTITLE}}": sub, "{{SHORT}}": a.short or a.title, "{{AUTHOR}}": a.author,
           "{{AFFILIATION}}": a.affiliation, "{{DATE}}": a.date}
    if a.guide != "CLAUDE.md":
        (out / "CLAUDE.md").rename(out / a.guide)
        g = out / a.guide
        g.write_text(g.read_text(encoding="utf-8").replace("# CLAUDE.md", "# " + a.guide, 1), encoding="utf-8", newline="\n")
    for f in (out / "index.html", out / a.guide):
        s = f.read_text(encoding="utf-8")
        for k, v in rep.items():
            s = s.replace(k, v)
        f.write_text(s, encoding="utf-8", newline="\n")
    if a.logo:
        src = Path(a.logo)
        dst = out / "assets" / "img" / ("logo" + src.suffix.lower())
        shutil.copy(src, dst)
        idx = out / "index.html"
        s = idx.read_text(encoding="utf-8").replace("assets/img/logo-placeholder.svg", "assets/img/" + dst.name)
        idx.write_text(s, encoding="utf-8", newline="\n")
        (out / "assets" / "img" / "logo-placeholder.svg").unlink(missing_ok=True)
    recolor(out, a.accent)
    print(f"已新建 {out}")
    print("下一步：改 index.html 的内容；用 scripts/audit.py、lint_deck.py、check_notes.py、shot.py 检查。")


if __name__ == "__main__":
    main()
