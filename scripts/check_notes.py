"""检查演讲者备注（不需要浏览器）。

用法：
  python check_notes.py <演示文稿>

逐页检查：
  - 每页都有 <div class="notes">，且按固定结构书写：时间 → 要点 → 讲稿 → 过渡 → 备查（备查可省略）
  - 首行的“点击 n 下”与页面上 data-step 的组数一致；讲稿里“▶ 第 k 下”依次为 1…n
  - 备注里不能有 $…$（演讲者视图不渲染公式，要写成 Unicode：x²、≤、θ、‖）
  - 备注里引用的“第 N 页”存在，并列出对应标题，便于调整页序后核对
最后给出各页时间之和。
"""
import re
import sys

from _browser import deck_file, slides, split_notes, utf8_stdout


def text(h):
    return re.sub(r"<[^>]+>", "", h)


def main():
    utf8_stdout()
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    deck = deck_file(sys.argv[1])
    ss = slides(deck.read_text(encoding="utf-8"))
    titles = {s["n"]: s["title"] for s in ss}
    problems, refs, total = [], [], 0.0
    for s in ss:
        n = s["n"]
        page, note = split_notes(s["html"])
        if note is None:
            problems.append(f"第 {n} 页「{s['title']}」没有备注")
            continue
        steps = sorted({float(x) for x in re.findall(r'data-step="([\d.]+)"', page)})
        marks = [int(x) for x in re.findall(r"▶ 第 (\d+) 下", note)]
        head = re.search(r"点击 (\d+) 下", note)
        nclick = int(head.group(1)) if head else 0
        if nclick != len(steps):
            problems.append(f"第 {n} 页：首行写点击 {nclick} 下，页面有 {len(steps)} 组 data-step")
        if marks != list(range(1, len(steps) + 1)):
            problems.append(f"第 {n} 页：讲稿里的 ▶ 标记为 {marks}，应为 {list(range(1, len(steps) + 1))}")
        is_special = any(c in s["cls"] for c in ("slide--cover", "slide--section"))
        for key in ("要点", "讲稿"):
            if f"<strong>{key}</strong>" not in note:
                problems.append(f"第 {n} 页：缺少「{key}」")
        if not is_special and "<strong>过渡</strong>" not in note and n != len(ss) \
                and not re.search(r"总结|附录|结束|谢谢", s["title"] + note):
            problems.append(f"第 {n} 页：缺少「过渡」（总结页、最后一页和附录可省略）")
        if "$" in note:
            problems.append(f"第 {n} 页：备注里有 $，演讲者视图不渲染公式")
        t = re.search(r"约 ?([\d.]+) ?分钟", note)
        sec = re.search(r"约 ?(\d+) ?秒", note)
        total += float(t.group(1)) if t else (int(sec.group(1)) / 60 if sec else 0)
        if not t and not sec and "不计入" not in note:
            problems.append(f"第 {n} 页：首行没有时间（约 x 分钟 / 约 x 秒）")
        for seg in re.findall(r"第 ([\d、，, 和至到–-]+?) 页", text(note)):
            for x in re.findall(r"\d+", seg):
                refs.append((n, int(x)))
    for n, r in refs:
        print(f"  第 {n} 页备注 → 第 {r} 页 {titles.get(r, '（不存在！）')}")
        if r not in titles:
            problems.append(f"第 {n} 页备注引用了不存在的第 {r} 页")
    print(f"{len(ss)} 页，备注时间合计约 {total:.1f} 分钟")
    print("问题：" + ("无" if not problems else ""))
    for p in problems:
        print("  ✗", p)
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
