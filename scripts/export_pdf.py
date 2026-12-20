"""导出 PDF：每页截一张 2 倍清晰度的完整画面（所有步骤都出现），无损合成为 16:9 的 PDF。

用法：
  python export_pdf.py <演示文稿> <输出.pdf> [--author 作者] [--title 标题] [--steps]

- 默认一页幻灯片对应一页 PDF，显示完整画面（相当于 ?still=1）。
- 交互页需要多个状态时，在 <section> 上写 data-pdf，每个状态是一段 URL 参数，用 | 分隔：
      <section class="slide" data-title="…" data-pdf="demo=a | demo=b">   → 导出两页
  data-pdf="skip" 表示不导出这一页。
- --steps：有逐步出现的页，每一步各导一页（讲义用；默认不需要）。
- 输出文件直接覆盖，不生成副本。中间截图放在临时目录，完成后自动删除。
依赖：Pillow（pip install pillow）。
"""
import argparse
import io
import re
import sys
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from _browser import cleanup, deck_file, screenshot, slides, utf8_stdout, work_dir

PW, PH = 1200, 675  # PDF 页面尺寸（pt），1600×900 px 按 96 dpi


def jobs_for(deck_html, steps):
    jobs = []
    for s in slides(deck_html):
        spec = s["attrs"].get("data-pdf", "").strip()
        if spec == "skip":
            continue
        if spec:
            for v in spec.split("|"):
                jobs.append((s["n"], "still=1&" + v.strip().lstrip("?&")))
            continue
        nsteps = len(set(re.findall(r'data-step="([\d.]+)"', s["html"])))
        if steps and nsteps:
            for k in range(nsteps + 1):
                jobs.append((s["n"], f"still=1&step={k}"))
        else:
            jobs.append((s["n"], "still=1"))
    return jobs


def pdfstr(s):
    return b"<FEFF" + s.encode("utf-16-be").hex().upper().encode() + b">"


def write_pdf(pngs, out, title, author):
    from PIL import Image
    objs = []

    def add(b):
        objs.append(b)
        return len(objs)

    add(b"")  # 1 catalog
    add(b"")  # 2 pages
    kids = []
    for path in pngs:
        im = Image.open(path).convert("RGB")
        w, h = im.size
        data = zlib.compress(im.tobytes(), 9)
        img = add(b"<< /Type /XObject /Subtype /Image /Width %d /Height %d /ColorSpace /DeviceRGB /BitsPerComponent 8 "
                  b"/Filter /FlateDecode /Length %d >>\nstream\n" % (w, h, len(data)) + data + b"\nendstream")
        content = b"q %d 0 0 %d 0 0 cm /Im0 Do Q" % (PW, PH)
        cont = add(b"<< /Length %d >>\nstream\n" % len(content) + content + b"\nendstream")
        kids.append(add(b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %d %d] /Resources << /XObject << /Im0 %d 0 R >> >> "
                        b"/Contents %d 0 R >>" % (PW, PH, img, cont)))
    objs[0] = b"<< /Type /Catalog /Pages 2 0 R >>"
    objs[1] = b"<< /Type /Pages /Kids [" + b" ".join(b"%d 0 R" % k for k in kids) + b"] /Count %d >>" % len(kids)
    meta = b"<< /Title " + pdfstr(title) + (b" /Author " + pdfstr(author) if author else b"") + b" >>"
    info = add(meta)
    buf = io.BytesIO()
    buf.write(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    offs = []
    for i, o in enumerate(objs, 1):
        offs.append(buf.tell())
        buf.write(b"%d 0 obj\n" % i + o + b"\nendobj\n")
    x = buf.tell()
    buf.write(b"xref\n0 %d\n0000000000 65535 f \n" % (len(objs) + 1))
    for o in offs:
        buf.write(b"%010d 00000 n \n" % o)
    buf.write(b"trailer\n<< /Size %d /Root 1 0 R /Info %d 0 R >>\nstartxref\n%d\n%%%%EOF\n" % (len(objs) + 1, info, x))
    Path(out).write_bytes(buf.getvalue())
    return len(kids), len(buf.getvalue())


def main():
    utf8_stdout()
    ap = argparse.ArgumentParser()
    ap.add_argument("deck")
    ap.add_argument("out")
    ap.add_argument("--title", help="PDF 元数据标题，默认取 <title>")
    ap.add_argument("--author", default="")
    ap.add_argument("--steps", action="store_true", help="逐步出现的页每一步各导一页")
    ap.add_argument("--workers", type=int, default=4)
    a = ap.parse_args()
    try:
        import PIL  # noqa: F401
    except ImportError:
        sys.exit("需要 Pillow：pip install pillow")
    deck = deck_file(a.deck)
    html = deck.read_text(encoding="utf-8")
    title = a.title or (re.search(r"<title>([^<]*)</title>", html) or [None, ""])[1]
    jobs = jobs_for(html, a.steps)
    tmp = work_dir("export")
    try:
        def shoot(ij):
            i, (n, q) = ij
            f = tmp / f"p{i:03d}.png"
            ok = screenshot(deck, f, q, n, scale=2)
            return f, ok, n, q

        with ThreadPoolExecutor(max_workers=a.workers) as ex:
            res = list(ex.map(shoot, enumerate(jobs, 1)))
        failed = [(n, q) for f, ok, n, q in res if not ok]
        if failed:
            sys.exit(f"截图失败：{failed}")
        pages, size = write_pdf([f for f, *_ in res], a.out, title, a.author)
        print(f"已导出 {a.out}：{pages} 页，{size / 1e6:.1f} MB")
        multi = {}
        for n, q in jobs:
            multi.setdefault(n, []).append(q)
        for n, qs in multi.items():
            if len(qs) > 1:
                print(f"  第 {n} 页导出 {len(qs)} 页：{' | '.join(q.replace('still=1&', '') for q in qs)}")
    finally:
        cleanup(tmp)


if __name__ == "__main__":
    main()
