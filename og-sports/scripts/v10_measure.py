"""OG SPORTS v10 measurements: python scripts/v10_measure.py <base_url> <out_dir> <mode>

shots  — rest frames 1440×900, 390×844 (DPR 3), 320×640 (neutral pose) + a tilted frame (3D depth); overflow, errors
iou    — silhouette IoU at rest (neutral pose) against the SVG drawn at the same rect, 1440×900 and 390×844
drag   — pointer trace through the mark (capture hook, 60 steps/s, pose held neutral so only the pull counts): frames
         before / during / after; the body must stay ONE mass per letter (pieces in the image == pieces at rest, no
         tear, no merge), IoU recovery over time
video  — the same drag with the natural float, 30 fps, 7 s, encoded to drag.mp4 (ffmpeg, H.264)
bg     — background at rest: two frames 2 s apart on the real rAF without input, the mark's region masked
fps    — real rAF on the real GPU (Intel HD 530, ANGLE D3D11), 1440×900, 20 s with continuous pointer movement
lcp    — phone 390×844 (DPR 3), Slow 4G (400 kbit/s, 400 ms RTT) + CPU 4×, cold cache, 3 runs
calm   — reduced motion (still frame, no loop) and no WebGL (SVG on the CSS universe)
"""

import json
import math
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

BASE, OUT, MODE = sys.argv[1].rstrip("/"), Path(sys.argv[2]), sys.argv[3]
OUT.mkdir(parents=True, exist_ok=True)
ARGS = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"]
L = "window.__liquid"

# reference mask: the SVG drawn at the <img> rect; test mask: the raymarched body (mask render, hit = white)
IOU_JS = """async () => {
  const L = window.__liquid, r = L.rect(), cv = document.getElementById('liquid-canvas');
  const W = cv.width, H = cv.height, s = W / innerWidth;
  const gl = cv.getContext('webgl2');
  L.frame(1);
  const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const ref = document.createElement('canvas'); ref.width = W; ref.height = H;
  const cx = ref.getContext('2d'); const im = new Image(); im.src = document.querySelector('.mark-img').currentSrc; await im.decode();
  cx.drawImage(im, r[0] * s, r[1] * s, r[2] * s, r[3] * s);
  const a = cx.getImageData(0, 0, W, H).data;
  // the region around the mark (rect + 12 % / 30 %), so the ground cannot help the score; drops outside count too
  const x0 = Math.max(0, Math.floor((r[0] - r[2] * .12) * s)), x1 = Math.min(W, Math.ceil((r[0] + r[2] * 1.12) * s));
  const y0 = Math.max(0, Math.floor((r[1] - r[3] * .3) * s)), y1 = Math.min(H, Math.ceil((r[1] + r[3] * 1.3) * s));
  let inter = 0, uni = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const refOn = a[(y * W + x) * 4 + 3] > 127;
    const on = px[((H - 1 - y) * W + x) * 4] > 127;
    if (refOn && on) inter++; if (refOn || on) uni++;
  }
  L.frame(0);
  return { iou: +(inter / uni).toFixed(4), W, H, rect: r.map(v => +v.toFixed(1)) };
}"""

# the body mask as a small grey image (for counting separate pieces in the picture)
MASK_JS = """() => {
  const L = window.__liquid, cv = document.getElementById('liquid-canvas'), gl = cv.getContext('webgl2');
  const W = cv.width, H = cv.height; L.frame(1);
  const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); L.frame(0);
  const out = new Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out[y * W + x] = px[((H - 1 - y) * W + x) * 4] > 127 ? 1 : 0;
  return { W, H, m: out.join('') };
}"""


def components(mask):
    """Connected pieces of a binary mask (4-neighbourhood), sizes in pixels, largest first."""
    h, w = mask.shape
    seen = np.zeros_like(mask, dtype=bool)
    sizes = []
    for y0, x0 in zip(*np.nonzero(mask)):
        if seen[y0, x0]:
            continue
        stack = [(y0, x0)]
        seen[y0, x0] = True
        n = 0
        while stack:
            y, x = stack.pop()
            n += 1
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= yy < h and 0 <= xx < w and mask[yy, xx] and not seen[yy, xx]:
                    seen[yy, xx] = True
                    stack.append((yy, xx))
        sizes.append(n)
    return sorted(sizes, reverse=True)


def pieces(page, rest_count):
    d = page.evaluate(MASK_JS)
    m = np.frombuffer(d["m"].encode(), dtype=np.uint8).reshape(d["H"], d["W"]) - 48
    sizes = [s for s in components(m.astype(bool)) if s >= 20]
    return {
        "pieces": len(sizes),
        "free": max(0, len(sizes) - rest_count),
        "sizes": sizes[:24],
    }


def launch(p, w, h, scale=1, mobile=False, query="", extra=None, args=ARGS):
    b = p.chromium.launch(channel="chrome", headless=True, args=args)
    ctx = b.new_context(
        viewport={"width": w, "height": h},
        device_scale_factor=scale,
        is_mobile=mobile,
        has_touch=mobile,
        **(extra or {}),
    )
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on(
        "console",
        lambda m: errors.append(m.text) if m.type in ("error", "warning") else None,
    )
    page.goto(BASE + "/" + query, wait_until="load")
    return b, page, errors


def wait_live(page):
    page.wait_for_function("window.__liquid && window.__liquid.live", timeout=60000)


def overflow(page):
    return page.evaluate("document.documentElement.scrollWidth - innerWidth")


def shots():
    res = {}
    with sync_playwright() as p:
        for name, (w, h, s, m) in {
            "1440": (1440, 900, 1, False),
            "390": (390, 844, 3, True),
            "320": (320, 640, 2, True),
        }.items():
            b, page, errors = launch(p, w, h, s, m, "?capture")
            wait_live(page)
            page.evaluate(f"{L}.neutral(true); {L}.advance(2)")
            page.wait_for_timeout(1200)
            page.screenshot(path=str(OUT / f"rest-{name}.png"))
            if name == "1440":
                page.evaluate(f"{L}.pose(0.38, -0.24); {L}.frame()")
                page.screenshot(path=str(OUT / "tilt-1440.png"))
            res[name] = {
                "overflowX": overflow(page),
                "errors": errors,
                "quality": page.evaluate(f"{L}.quality"),
                "markWidthCss": page.evaluate(f"{L}.rect()[2]"),
            }
            b.close()
    print(json.dumps(res, indent=1))
    (OUT / "shots.json").write_text(json.dumps(res, indent=2))


def iou():
    res = {}
    with sync_playwright() as p:
        for name, (w, h, s, m) in {
            "1440x900": (1440, 900, 1, False),
            "390x844": (390, 844, 3, True),
        }.items():
            b, page, errors = launch(p, w, h, s, m, "?capture")
            wait_live(page)
            page.evaluate(f"{L}.neutral(true); {L}.advance(3)")
            res[name] = page.evaluate(IOU_JS)
            res[name]["errors"] = errors
            b.close()
    print(json.dumps(res, indent=1))
    (OUT / "iou.json").write_text(json.dumps(res, indent=2))


def trace(r, n):
    """A wavy pass from left to right through the mark (OG and the top of SPORTS)."""
    x0, x1, yc = r[0] + r[2] * 0.03, r[0] + r[2] * 0.82, r[1] + r[3] * 0.36
    for i in range(n + 1):
        t = i / n
        yield (
            i,
            r[0] + 0 * t + (x0 - r[0]) + (x1 - x0) * t,
            yc + r[3] * 0.22 * math.sin(t * 6.283 * 1.3),
        )


def drag():
    with sync_playwright() as p:
        b, page, errors = launch(p, 1440, 900, 1, False, "?capture")
        wait_live(page)
        page.evaluate(f"{L}.neutral(true); {L}.advance(1)")
        r = page.evaluate(f"{L}.rect()")
        rest_pieces = pieces(page, 0)["pieces"]
        page.screenshot(path=str(OUT / "drag-0-before.png"))
        n, during = 72, []
        for i, x, y in trace(r, n):
            page.evaluate(
                f"([x, y, t]) => {{ {L}.pointer(x, y, true, t); {L}.advance(1/60); }}",
                [x, y, i * 1000 / 60],
            )
            if i in (36, 72):
                page.screenshot(path=str(OUT / f"drag-1-during-{i // 36}.png"))
                during.append(
                    {
                        "step": i,
                        "api": page.evaluate(f"{L}.grabs()"),
                        "image": pieces(page, rest_pieces),
                    }
                )
        page.evaluate(f"{L}.pointer(0, 0, false)")
        rec, t, best_free = [], 0.0, None
        for step in [0.25] * 14:
            page.evaluate(f"{L}.advance({step})")
            t += step
            row = {
                "t": round(t, 2),
                "iou": page.evaluate(IOU_JS)["iou"],
                "api": page.evaluate(f"{L}.grabs()"),
            }
            if t <= 3.0:
                row["image"] = pieces(page, rest_pieces)
            rec.append(row)
            for mark in (0.25, 0.5, 1.0, 1.5, 3.0):
                if abs(t - mark) < 1e-6:
                    page.screenshot(path=str(OUT / f"drag-2-after-{mark:.2f}s.png"))
        res = {
            "restPieces": rest_pieces,
            "during": during,
            "recovery": rec,
            "errors": errors,
            "backToIou093AfterS": next(
                (x["t"] for x in rec if x["iou"] >= 0.93), None
            ),
            "allGrabsGoneAfterS": next(
                (x["t"] for x in rec if x["api"]["active"] == 0), None
            ),
            "maxPiecesDeviation": max(
                abs(r["image"]["pieces"] - rest_pieces)
                for r in during + [x for x in rec if "image" in x]
            ),
            "restIou": None,
        }
        print(json.dumps(res, indent=1))
        (OUT / "drag.json").write_text(json.dumps(res, indent=2))
        b.close()
    # one contact sheet: before, 2 × during, after 0.25 / 0.5 / 1.0 / 1.5 / 3.0 s
    names = [
        "drag-0-before",
        "drag-1-during-1",
        "drag-1-during-2",
        "drag-2-after-0.25s",
        "drag-2-after-0.50s",
        "drag-2-after-1.00s",
        "drag-2-after-1.50s",
        "drag-2-after-3.00s",
    ]
    ims = [
        Image.open(OUT / f"{nm}.png")
        .convert("RGB")
        .crop((40, 120, 1400, 680))
        .resize((680, 280))
        for nm in names
    ]
    sheet = Image.new("RGB", (1360, 1120))
    for k, im in enumerate(ims):
        sheet.paste(im, ((k % 2) * 680, (k // 2) * 280))
    sheet.save(OUT / "drag-sequence.jpg", quality=86)


def video():
    frames = OUT / "_frames"
    shutil.rmtree(frames, ignore_errors=True)
    frames.mkdir()
    with sync_playwright() as p:
        b, page, errors = launch(p, 1440, 900, 1, False, "?capture")
        wait_live(page)
        page.evaluate(f"{L}.advance(0.5)")
        r = page.evaluate(f"{L}.rect()")
        k = 0

        def shot():
            nonlocal k
            page.screenshot(path=str(frames / f"f{k:04d}.png"))
            k += 1

        for _ in range(30):  # 1 s floating
            page.evaluate(f"{L}.advance(1/30)")
            shot()
        n = 72  # 1.2 s drag at 60 steps/s, a frame every 2 steps
        for i, x, y in trace(r, n):
            page.evaluate(
                f"([x, y, t]) => {{ {L}.pointer(x, y, true, t); {L}.advance(1/60); }}",
                [x, y, i * 1000 / 60],
            )
            if i % 2 == 0:
                shot()
        # 1.5 s: the pointer hovers just above the O (outside the mark): the mass should lean out towards it
        for j in range(45):
            t = j / 44
            x, y = r[0] + r[2] * (0.12 + 0.3 * t), r[1] - r[3] * 0.22
            page.evaluate(
                f"([x, y, t]) => {{ {L}.pointer(x, y, true, t); {L}.advance(1/30); }}",
                [x, y, 1300 + j * 1000 / 30],
            )
            shot()
            if j == 40:
                page.screenshot(path=str(OUT / "hover-1440.png"))
        page.evaluate(f"{L}.pointer(0, 0, false)")
        for _ in range(120):  # 4 s after
            page.evaluate(f"{L}.advance(1/30)")
            shot()
        b.close()
    mp4 = OUT / "drag.mp4"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-framerate",
            "30",
            "-i",
            str(frames / "f%04d.png"),
            "-vf",
            "scale=1280:-2",
            "-c:v",
            "libx264",
            "-crf",
            "26",
            "-preset",
            "slow",
            "-pix_fmt",
            "yuv420p",
            "-threads",
            "2",
            str(mp4),
        ],
        check=True,
    )
    for t in (0.8, 1.6, 2.0, 2.6, 3.4, 4.0, 5.0, 7.5):
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-ss",
                str(t),
                "-i",
                str(mp4),
                "-frames:v",
                "1",
                str(OUT / f"mp4-{t:.1f}s.jpg"),
            ],
            check=True,
        )
    shutil.rmtree(frames, ignore_errors=True)
    res = {"bytes": mp4.stat().st_size, "seconds": round(k / 30, 2), "frames": k}
    print(json.dumps(res))
    (OUT / "video.json").write_text(json.dumps(res, indent=2))


def bg():
    with sync_playwright() as p:
        b, page, errors = launch(p, 1440, 900)
        wait_live(page)
        page.wait_for_timeout(2500)
        r = page.evaluate(f"{L}.rect()")
        page.screenshot(path=str(OUT / "bg-a.png"))
        page.wait_for_timeout(2000)
        page.screenshot(path=str(OUT / "bg-b.png"))
        b.close()
    a = np.asarray(Image.open(OUT / "bg-a.png").convert("L"), dtype=np.float64)
    c = np.asarray(Image.open(OUT / "bg-b.png").convert("L"), dtype=np.float64)
    keep = np.ones_like(a, dtype=bool)
    # mask the mark (rect + float margin) and the claim / footer text, which are DOM and do not move anyway
    keep[
        max(0, int(r[1] - 90)) : int(r[1] + r[3] + 90),
        max(0, int(r[0] - 90)) : int(r[0] + r[2] + 90),
    ] = False
    res = {
        "meanA": round(a[keep].mean(), 3),
        "meanB": round(c[keep].mean(), 3),
        "meanDiffPctOfFullScale": round(
            abs(a[keep].mean() - c[keep].mean()) / 255 * 100, 4
        ),
        "meanAbsPixelDiffPctOfFullScale": round(
            np.abs(a[keep] - c[keep]).mean() / 255 * 100, 4
        ),
        "meanRelDiffPct": round(
            abs(a[keep].mean() - c[keep].mean()) / max(a[keep].mean(), 1e-6) * 100, 3
        ),
        "errors": errors,
    }
    print(json.dumps(res))
    (OUT / "bg.json").write_text(json.dumps(res, indent=2))


def fps():
    with sync_playwright() as p:
        b, page, errors = launch(p, 1440, 900)
        wait_live(page)
        page.wait_for_timeout(1500)
        renderer = page.evaluate("""() => { const gl = document.createElement('canvas').getContext('webgl2');
            const e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e.UNMASKED_RENDERER_WEBGL); }""")
        res = page.evaluate("""async () => {
          const times = []; let last = performance.now(); const t0 = last; const dur = 20000; let maxGrabs = 0;
          await new Promise(done => { function f(now) { times.push(now - last); last = now; const x = (now - t0) / dur;
            dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: 720 + Math.sin(now / 500) * 560, clientY: 360 + Math.cos(now / 700) * 110 }));
            maxGrabs = Math.max(maxGrabs, window.__liquid.grabs().active);
            if (x < 1) requestAnimationFrame(f); else done(); } requestAnimationFrame(f); });
          const d = times.slice(5).sort((a, b) => a - b); const mean = d.reduce((a, b) => a + b, 0) / d.length;
          return { frames: d.length, meanFps: +(1000 / mean).toFixed(1), p5Fps: +(1000 / d[Math.floor(d.length * 0.95)]).toFixed(1),
                   worstMs: +d[d.length - 1].toFixed(1), quality: window.__liquid.quality, fpsSeen: window.__liquid.fps, maxGrabs };
        }""")
        res["renderer"] = renderer
        res["errors"] = errors
        print(json.dumps(res))
        (OUT / "fps-desktop.json").write_text(json.dumps(res, indent=2))
        b.close()


def lcp():
    out = []
    with sync_playwright() as p:
        for run in range(3):
            b = p.chromium.launch(channel="chrome", headless=True, args=ARGS)
            ctx = b.new_context(
                viewport={"width": 390, "height": 844},
                device_scale_factor=3,
                is_mobile=True,
                has_touch=True,
            )
            page = ctx.new_page()
            cdp = ctx.new_cdp_session(page)
            cdp.send("Network.enable")
            cdp.send("Network.setCacheDisabled", {"cacheDisabled": True})
            cdp.send(
                "Network.emulateNetworkConditions",
                {
                    "offline": False,
                    "latency": 400,
                    "downloadThroughput": 400 * 1024 / 8,
                    "uploadThroughput": 400 * 1024 / 8,
                },
            )
            cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
            page.add_init_script(
                """window.__lcp = []; new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lcp.push({ t: e.startTime, el: e.element ? (e.element.className || e.element.tagName) : '', url: e.url || '' }); }).observe({ type: 'largest-contentful-paint', buffered: true });"""
            )
            page.goto(BASE + "/", wait_until="load", timeout=120000)
            page.wait_for_timeout(6000)
            entries = page.evaluate("window.__lcp")
            bytes_ = page.evaluate(
                "performance.getEntriesByType('resource').reduce((a, r) => a + (r.transferSize || 0), 0) + (performance.getEntriesByType('navigation')[0]?.transferSize || 0)"
            )
            live = page.evaluate("!!(window.__liquid && window.__liquid.live)")
            last = entries[-1] if entries else None
            out.append(
                {
                    "run": run + 1,
                    "lcpMs": round(last["t"]) if last else None,
                    "lcpElement": last["el"] if last else None,
                    "lcpUrl": last["url"] if last else None,
                    "bytesAt6s": bytes_,
                    "mercuryLiveAfter6s": live,
                }
            )
            if run == 0:
                page.screenshot(path=str(OUT / "lcp-phone-view.png"))
            b.close()
    print(json.dumps(out))
    (OUT / "lcp-phone.json").write_text(json.dumps(out, indent=2))


def calm():
    res = {}
    with sync_playwright() as p:
        for name, opts in {
            "reduced-motion": {"reduced_motion": "reduce"},
            "no-webgl": {},
        }.items():
            args = ARGS + (
                ["--disable-webgl", "--disable-3d-apis"] if name == "no-webgl" else []
            )
            b, page, errors = launch(p, 1440, 900, extra=opts, args=args)
            page.wait_for_timeout(3500)
            r = page.evaluate("""() => {
              const cv = document.getElementById('liquid-canvas'); const img = document.querySelector('.mark-img');
              return { cls: document.documentElement.className, mercury: !!window.__liquid, interactive: window.__liquid?.interactive ?? null,
                       imgOpacity: getComputedStyle(img).opacity, canvasOpacity: getComputedStyle(cv).opacity,
                       imgVisibleWidth: img.getBoundingClientRect().width };
            }""")
            page.screenshot(path=str(OUT / f"calm-{name}-a.png"))
            page.wait_for_timeout(800)
            page.screenshot(path=str(OUT / f"calm-{name}-b.png"))
            r["identicalScreenshots800ms"] = (
                OUT / f"calm-{name}-a.png"
            ).read_bytes() == (OUT / f"calm-{name}-b.png").read_bytes()
            r["errors"] = errors
            res[name] = r
            b.close()
    print(json.dumps(res, indent=1))
    (OUT / "calm.json").write_text(json.dumps(res, indent=2))


{
    "shots": shots,
    "iou": iou,
    "drag": drag,
    "video": video,
    "bg": bg,
    "fps": fps,
    "lcp": lcp,
    "calm": calm,
}[MODE]()
