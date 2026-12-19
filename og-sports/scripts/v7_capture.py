"""OG SPORTS v7 capture: exact film frames for review shots, poster, stills and the scroll video.

Uses the page's own capture hook (?capture -> window.__film.renderAt) so every frame is deterministic.
Usage: python scripts/v7_capture.py <base_url> <out_dir> [shots|stills|video|gpu]
"""

import json
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE, OUT, MODE = (
    sys.argv[1].rstrip("/"),
    Path(sys.argv[2]),
    (sys.argv[3] if len(sys.argv) > 3 else "shots"),
)
OUT.mkdir(parents=True, exist_ok=True)
ARGS = [
    "--enable-gpu",
    "--ignore-gpu-blocklist",
    "--use-angle=d3d11",
    "--enable-unsafe-swiftshader",
]

# (scene index, progress) moments: per scene the built world, the words forward (read), the words back
MOMENTS = {
    "0-closed": (0, 0.0),
    "0-door": (0, 0.12),
    "0-logo-depth": (0, 0.2),
    "0-logo-read": (0, 0.4),
    "0-claim-read": (0, 0.64),
    "0-back": (0, 0.95),
    "1-build": (1, 0.16),
    "1-read": (1, 0.66),
    "1-back": (1, 0.97),
    "2-build": (2, 0.16),
    "2-read": (2, 0.66),
    "2-back": (2, 0.97),
    "3-build": (3, 0.16),
    "3-read": (3, 0.66),
    "3-back": (3, 0.97),
    "4-build": (4, 0.2),
    "4-read": (4, 0.66),
    "4-back": (4, 0.97),
}

GOTO_JS = """([i, q]) => { const el = document.querySelectorAll('.scene[data-scene]')[i];
  const top = el.getBoundingClientRect().top + scrollY; const y = top + q * (el.offsetHeight - innerHeight);
  scrollTo({ top: Math.round(y), behavior: "instant" }); return Math.round(y); }"""


def open_page(p, w, h, scale, mobile, query="capture&t=14"):
    browser = p.chromium.launch(channel="chrome", headless=True, args=ARGS)
    ctx = browser.new_context(
        viewport={"width": w, "height": h},
        device_scale_factor=scale,
        is_mobile=mobile,
        has_touch=mobile,
    )
    page = ctx.new_page()
    page.goto(f"{BASE}/?{query}", wait_until="load")
    page.wait_for_function("window.__film && window.__film.live", timeout=60000)
    page.evaluate("window.__film.manual = true")
    return browser, page


def frame(page, i, q, t, steps=45):
    page.evaluate(GOTO_JS, [i, q])
    page.wait_for_timeout(60)
    page.evaluate(f"window.__film.renderAt({t}, {steps})")


def shots():
    with sync_playwright() as p:
        for tag, (w, h, scale, mobile) in {
            "1440x900": (1440, 900, 1, False),
            "390x844": (390, 844, 2, True),
        }.items():
            browser, page = open_page(p, w, h, scale, mobile)
            for name, (i, q) in MOMENTS.items():
                frame(page, i, q, 14)
                page.screenshot(path=str(OUT / f"{name}-{tag}.png"))
            browser.close()


def stills():
    """Poster (first frame, no words) and one still per scene without words for the calm version."""
    with sync_playwright() as p:
        for tag, (w, h, scale, mobile) in {
            "1440": (1440, 900, 1, False),
            "portrait": (390, 844, 2, True),
        }.items():
            browser, page = open_page(p, w, h, scale, mobile, "capture&t=14&notext")
            page.add_style_tag(
                content=".site-header,.scene-cue{visibility:hidden!important}"
            )
            frame(page, 0, 0.0, 14)
            page.screenshot(path=str(OUT / f"poster-{tag}.png"))
            if tag == "1440":
                for n, (i, q) in enumerate(
                    [(0, 0.5), (1, 0.45), (2, 0.45), (3, 0.45), (4, 0.6)]
                ):
                    frame(page, i, q, 14)
                    page.screenshot(path=str(OUT / f"scene-{n}-1440.png"))
            browser.close()


def video(w=1440, h=900, seconds=48, fps=30):
    """A continuous scroll through the whole film, frame by frame, piped into ffmpeg (H.264)."""
    with sync_playwright() as p:
        browser, page = open_page(p, w, h, 1, False, "capture&t=0")
        page.add_style_tag(content=".scene-cue{visibility:hidden!important}")
        total = page.evaluate(
            "document.getElementById('welt').getBoundingClientRect().top + scrollY - innerHeight * 0.3"
        )
        out = OUT / f"og-sports-v7-scroll-{w}x{h}.mp4"
        ff = subprocess.Popen(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-f",
                "image2pipe",
                "-framerate",
                str(fps),
                "-i",
                "-",
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
                "-crf",
                "20",
                "-preset",
                "medium",
                str(out),
            ],
            stdin=subprocess.PIPE,
        )
        n = seconds * fps
        for k in range(n):
            x = k / (n - 1)
            e = x * x * (3 - 2 * x) * 0.15 + x * 0.85  # gentle ease at both ends
            page.evaluate(f"scrollTo({{top: {round(e * total)}, behavior: 'instant'}})")
            page.evaluate(f"window.__film.renderAt({k / fps + 2}, 1)")
            ff.stdin.write(page.screenshot(type="jpeg", quality=92))
        ff.stdin.close()
        ff.wait()
        browser.close()
        print(out)


def gpu():
    with sync_playwright() as p:
        browser, page = open_page(p, 1440, 900, 1, False, "")
        info = page.evaluate("""() => { const gl = document.createElement('canvas').getContext('webgl2');
            const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'n/a'; }""")
        print(json.dumps({"renderer": info}))
        browser.close()


{"shots": shots, "stills": stills, "video": video, "gpu": gpu}[MODE]()
