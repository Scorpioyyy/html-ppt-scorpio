"""对比两份 PDF（导出前后），列出画面有变化的页，用来确认一次修改只影响了预期的页。

用法：
  python pdf_diff.py 旧.pdf 新.pdf

只适用于 export_pdf.py 导出的 PDF（每页一张图）。比较时忽略两类噪声：最下面几行像素（截图边缘偶尔有一像素的细线），
以及亮度差不超过 16/255 的像素（矢量图抗锯齿的细微抖动，肉眼不可见）。
依赖：Pillow、pypdf（pip install pillow pypdf）。
"""
import sys

from _browser import utf8_stdout


def main():
    utf8_stdout()
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    from PIL import ImageChops
    from pypdf import PdfReader
    a, b = PdfReader(sys.argv[1]), PdfReader(sys.argv[2])
    na, nb = len(a.pages), len(b.pages)
    if na != nb:
        print(f"页数不同：{na} → {nb}（页数变了，逐页对比只到较短的一份）")

    def img(r, i):
        im = r.pages[i].images[0].image.convert("RGB")
        w, h = im.size
        return im.crop((0, 0, w, h - 4))

    changed = []
    for i in range(min(na, nb)):
        x, y = img(a, i), img(b, i)
        if x.size != y.size or ImageChops.difference(x, y).convert("L").point(lambda v: 255 if v > 16 else 0).getbbox():
            changed.append(i + 1)
    print("有变化的页（PDF 页码）：", changed or "无")


if __name__ == "__main__":
    main()
