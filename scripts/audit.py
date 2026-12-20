"""版面自检：在无头浏览器里打开演示文稿，逐页量溢出、孤字、小字号、首行被顶起等问题。

用法：
  python audit.py <演示文稿目录或 index.html> [--dbg N]

输出各项结果；OVER / WIDE / ORPHAN / SMALL 必须为空，PUSHED 应为空，THIN 仅供参考。
有必须修的问题时退出码为 1。检查逻辑在演示文稿的 assets/audit.js（?audit=1）里。
"""
import argparse
import json
import re
import sys

from _browser import deck_file, dump_dom, utf8_stdout

LABELS = [
    ("over", "OVER   纵向溢出 px", True),
    ("wide", "WIDE   横向撑出 px", True),
    ("orphan", "ORPHAN 末行孤字", True),
    ("small", "SMALL  字号 < 18px", True),
    ("pushed", "PUSHED 首行被顶起 px（标准 28）", False),
    ("thin", "THIN   正文偏空 %（仅供参考）", False),
]


def main():
    utf8_stdout()
    ap = argparse.ArgumentParser()
    ap.add_argument("deck")
    ap.add_argument("--dbg", type=int, help="输出第 N 页正文各子元素的位置和高度")
    a = ap.parse_args()
    deck = deck_file(a.deck)
    q = "still=1&audit=1" + (f"&dbg={a.dbg}" if a.dbg else "")
    dom = dump_dom(deck, q)
    m = re.search(r'<script type="application/json" id="audit-result">(.*?)</script>', dom, re.S)
    if not m:
        t = re.search(r"<title>([^<]*)", dom)
        sys.exit("没有拿到检查结果。演示文稿是否引入了 assets/audit.js？" + (f"\ntitle: {t.group(1)}" if t else ""))
    r = json.loads(m.group(1))
    bad = False
    for key, label, must in LABELS:
        items = r.get(key, [])
        mark = "✗" if (items and must) else ("!" if items else "✓")
        print(f"{mark} {label}: {'  '.join(items) if items else '无'}")
        bad |= bool(items and must)
    for line in r.get("dbg", []):
        print("  ", line)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
