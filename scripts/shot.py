"""截图：把指定页渲染成 1600×900 的 PNG，供逐页目检。

用法：
  python shot.py <演示文稿> 3 5 9             # 第 3、5、9 页，完整显示（所有步骤都出现）
  python shot.py <演示文稿> 7 --step 1        # 第 7 页只显示前 1 组步骤（检查中间状态）
  python shot.py <演示文稿> 14 --q "demo=b"   # 附加 URL 参数，例如预设交互演示的状态
  python shot.py <演示文稿> all               # 全部页
  python shot.py --clean                      # 删除所有截图

截图默认放在系统临时目录 html-ppt-scorpio/shots/ 下（不进演示文稿目录），文件名 s<页码>[-<后缀>].png；
截完逐张打开查看，汇报前确认无误，阶段收尾时 --clean。
"""
import argparse
import re
import shutil
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from _browser import deck_file, screenshot, slides, utf8_stdout

SHOTS = Path(tempfile.gettempdir()) / "html-ppt-scorpio" / "shots"


def main():
    utf8_stdout()
    ap = argparse.ArgumentParser()
    ap.add_argument("deck", nargs="?")
    ap.add_argument("pages", nargs="*", help="页码，或 all")
    ap.add_argument("--step", type=int, help="只显示前 k 组步骤")
    ap.add_argument("--q", default="", help="附加 URL 参数，如 'demo=b'")
    ap.add_argument("--suffix", default="", help="文件名后缀，便于对比改前改后")
    ap.add_argument("--out", default=str(SHOTS))
    ap.add_argument("--scale", type=int, default=1)
    ap.add_argument("--clean", action="store_true", help="删除截图目录")
    a = ap.parse_args()
    if a.clean:
        shutil.rmtree(SHOTS, ignore_errors=True)
        try:
            SHOTS.parent.rmdir()
        except OSError:
            pass
        print("已删除", SHOTS)
        return
    deck = deck_file(a.deck)
    n = len(slides(deck.read_text(encoding="utf-8")))
    pages = list(range(1, n + 1)) if (not a.pages or a.pages == ["all"]) else \
        [int(x) for p in a.pages for x in re.split(r"[,\s]+", p) if x]
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    q = "still=1" + (f"&step={a.step}" if a.step is not None else "") + (("&" + a.q.lstrip("?&")) if a.q else "")
    suf = ("-" + a.suffix) if a.suffix else ""

    def job(p):
        f = out / f"s{p}{suf}.png"
        screenshot(deck, f, q, p, scale=a.scale)
        return f

    with ThreadPoolExecutor(max_workers=4) as ex:
        for f in ex.map(job, pages):
            print(f if f.exists() else f"失败：{f}")


if __name__ == "__main__":
    main()
