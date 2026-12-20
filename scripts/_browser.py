"""公共工具：找到本机的 Chromium 内核浏览器（Chrome / Edge / Chromium），以无头模式截图或导出 DOM。

只用标准库。Windows、macOS、Linux 通用；也可以用环境变量 DECK_BROWSER 指定浏览器路径。
中间文件放在系统临时目录下的 html-ppt-scorpio/ 里，用完即删，不会写进演示文稿目录。
"""
import os
import re
import shutil
import subprocess
import sys
import tempfile
import uuid
from pathlib import Path

W, H = 1600, 900

CANDIDATES = [
    # Windows
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
    # macOS
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
]
NAMES = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "msedge", "chrome"]


def utf8_stdout():
    for s in (sys.stdout, sys.stderr):
        try:
            s.reconfigure(encoding="utf-8")
        except Exception:
            pass


def find_browser():
    env = os.environ.get("DECK_BROWSER")
    if env and Path(env).exists():
        return env
    for c in CANDIDATES:
        if c and Path(c).exists():
            return c
    for n in NAMES:
        p = shutil.which(n)
        if p:
            return p
    sys.exit("找不到 Chrome / Edge / Chromium。请安装其一，或用环境变量 DECK_BROWSER 指定浏览器路径。")


def work_dir(name="run"):
    d = Path(tempfile.gettempdir()) / "html-ppt-scorpio" / f"{name}-{uuid.uuid4().hex[:8]}"
    d.mkdir(parents=True, exist_ok=True)
    return d


def cleanup(d):
    shutil.rmtree(d, ignore_errors=True)
    try:
        d.parent.rmdir()  # 目录空了就一并删掉
    except OSError:
        pass


def deck_file(path):
    p = Path(path).resolve()
    if p.is_dir():
        p = p / "index.html"
    if not p.exists():
        sys.exit(f"找不到演示文稿：{p}")
    return p


def url(deck, query="", slide=None):
    """file:// 地址；query 不带 '?'，例如 'still=1&step=2'。"""
    u = deck.as_uri()
    if query:
        u += "?" + query.lstrip("?&")
    if slide:
        u += f"#/{slide}"
    return u


def _run(args, timeout=120):
    # 直接用 subprocess 启动（不经过 shell），Windows 下也能正常拿到无头浏览器的输出
    r = subprocess.run(args, capture_output=True, timeout=timeout)
    return r


def screenshot(deck, out_png, query="still=1", slide=1, scale=1, profile=None, budget=4000):
    """截一页：舞台 1600×900，scale=2 得到 3200×1800 的清晰图（导出 PDF 用）。"""
    prof = profile or work_dir("profile")
    args = [find_browser(), "--headless=new", f"--user-data-dir={prof}", "--disable-gpu", "--hide-scrollbars",
            "--force-color-profile=srgb", f"--force-device-scale-factor={scale}", f"--window-size={W},{H}",
            f"--virtual-time-budget={budget}", "--no-first-run", "--no-default-browser-check",
            f"--screenshot={Path(out_png).resolve()}", url(deck, query, slide)]
    _run(args)
    if profile is None:
        cleanup(prof)
    return Path(out_png).exists()


def dump_dom(deck, query, budget=8000):
    prof = work_dir("profile")
    args = [find_browser(), "--headless=new", f"--user-data-dir={prof}", "--disable-gpu",
            "--window-size=1634,997", f"--virtual-time-budget={budget}", "--no-first-run", "--no-default-browser-check",
            "--dump-dom", url(deck, query)]
    r = _run(args)
    cleanup(prof)
    return r.stdout.decode("utf-8", errors="replace")


# ---------- 解析 index.html（不依赖浏览器） ----------

SECTION_RE = re.compile(r'<section\s+class="slide[^"]*"[^>]*>.*?</section>', re.S)


def slides(html):
    """返回每页的 dict：n、title、cls、html（整段 section）、attrs。"""
    out = []
    for i, m in enumerate(SECTION_RE.finditer(html), 1):
        sec = m.group(0)
        head = sec[: sec.index(">") + 1]
        attr = dict(re.findall(r'([\w-]+)="([^"]*)"', head))
        out.append({"n": i, "title": attr.get("data-title", ""), "cls": attr.get("class", ""),
                    "attrs": attr, "html": sec})
    return out


def split_notes(sec):
    """把一页拆成（页面部分, 备注部分）。备注是 <div class="notes"> … </div>，位于 section 末尾。"""
    m = re.search(r'<div class="notes">(.*?)</div>\s*</section>', sec, flags=re.S)
    if not m:
        return sec, None
    return sec.replace(m.group(0), "</section>"), m.group(1)
