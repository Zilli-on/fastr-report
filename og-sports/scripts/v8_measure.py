"""OG SPORTS v8 measurements: python scripts/v8_measure.py <base_url> <out_dir> <mode>

shots  — rest frames 1440×900, 390×844 (DPR 3), 320×640 and 1440 full page; overflow + console errors
iou    — silhouette IoU at rest against the SVG drawn at the same rect (geometry mask + luminance threshold),
         1440×900 and 390×844
drag   — pointer trace across the mark (capture hook, 60 steps/s): frames before / during / after and the IoU
         recovery over time (when is the mark back within IoU ≥ 0.95)
fps    — real rAF on the real GPU (Intel HD 530, ANGLE D3D11), 1440×900, 20 s with continuous pointer movement
lcp    — phone 390×844 (DPR 3), Slow 4G (400 kbit/s, 400 ms RTT) + CPU 4×, cold cache, 3 runs
calm   — reduced motion (still frame, no loop) and no WebGL (SVG on grain)
"""

import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE, OUT, MODE = sys.argv[1].rstrip("/"), Path(sys.argv[2]), sys.argv[3]
OUT.mkdir(parents=True, exist_ok=True)
ARGS = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"]

# reference mask: the SVG drawn at the <img> rect; test mask: canvas pixels (geometry mask or luminance)
IOU_JS = """async (mode) => {
  const L = window.__liquid, r = L.rect(), cv = document.getElementById('liquid-canvas');
  const W = cv.width, H = cv.height, s = W / innerWidth;
  const gl = cv.getContext('webgl2');
  L.frame(mode === 'geometry' ? 1 : 0);
  const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const ref = document.createElement('canvas'); ref.width = W; ref.height = H;
  const cx = ref.getContext('2d'); const im = new Image(); im.src = document.querySelector('.mark-img').currentSrc; await im.decode();
  cx.drawImage(im, r[0] * s, r[1] * s, r[2] * s, r[3] * s);
  const a = cx.getImageData(0, 0, W, H).data;
  // only the region around the mark (rect + 12 %), so the ground cannot help the score
  const x0 = Math.max(0, Math.floor((r[0] - r[2] * .12) * s)), x1 = Math.min(W, Math.ceil((r[0] + r[2] * 1.12) * s));
  const y0 = Math.max(0, Math.floor((r[1] - r[3] * .3) * s)), y1 = Math.min(H, Math.ceil((r[1] + r[3] * 1.3) * s));
  let inter = 0, uni = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const refOn = a[(y * W + x) * 4 + 3] > 127;
    const gy = H - 1 - y; const v = px[(gy * W + x) * 4];
    const on = mode === 'geometry' ? v > 127 : v > 34;  // ground tops out near 23/255 (grain incl.), the darkest metal reflection is ~45/255
    if (refOn && on) inter++; if (refOn || on) uni++;
  }
  L.frame(0);
  return { iou: +(inter / uni).toFixed(4), W, H, rect: r.map(v => +v.toFixed(1)) };
}"""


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
            page.evaluate("window.__liquid.advance(2.5)")
            page.wait_for_timeout(1200)
            page.screenshot(path=str(OUT / f"rest-{name}.png"))
            res[name] = {
                "overflowX": overflow(page),
                "errors": errors,
                "quality": page.evaluate("window.__liquid.quality"),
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
            page.evaluate("window.__liquid.advance(3)")
            res[name] = {k: page.evaluate(IOU_JS, k) for k in ("geometry", "luminance")}
            res[name]["errors"] = errors
            b.close()
    print(json.dumps(res, indent=1))
    (OUT / "iou.json").write_text(json.dumps(res, indent=2))


def drag():
    with sync_playwright() as p:
        b, page, errors = launch(p, 1440, 900, 1, False, "?capture")
        wait_live(page)
        L = "window.__liquid"
        page.evaluate(f"{L}.advance(2)")
        r = page.evaluate(f"{L}.rect()")
        page.screenshot(path=str(OUT / "drag-0-before.png"))
        # a slow wavy pass from left to right through the middle of the mark, 1.2 s
        x0, x1, yc = r[0] - 60, r[0] + r[2] * 0.78, r[1] + r[3] * 0.38
        n = 72
        frames = {}
        for i in range(n + 1):
            t = i / n
            x = x0 + (x1 - x0) * t
            y = yc + 70 * __import__("math").sin(t * 6.283 * 1.2)
            page.evaluate(
                f"([x, y]) => {{ {L}.pointer(x, y); {L}.advance(1/60); }}", [x, y]
            )
            if i in (24, 48, 72):
                page.screenshot(path=str(OUT / f"drag-1-during-{i // 24}.png"))
        page.evaluate(f"{L}.pointer(0, 0, false)")
        rec = []
        t = 0.0
        for step in [0.25] * 12:
            page.evaluate(f"{L}.advance({step})")
            t += step
            v = page.evaluate(IOU_JS, "geometry")["iou"]
            rec.append({"t": round(t, 2), "iou": v})
            if abs(t - 0.5) < 1e-6:
                page.screenshot(path=str(OUT / "drag-2-after-0.5s.png"))
            if abs(t - 1.0) < 1e-6:
                page.screenshot(path=str(OUT / "drag-3-after-1.0s.png"))
            if abs(t - 2.0) < 1e-6:
                page.screenshot(path=str(OUT / "drag-4-after-2.0s.png"))
        during = None
        res = {"recovery": rec, "errors": errors}
        back = next((x["t"] for x in rec if x["iou"] >= 0.95), None)
        res["backToIou095AfterS"] = back
        print(json.dumps(res, indent=1))
        (OUT / "drag.json").write_text(json.dumps(res, indent=2))
        b.close()


def fps():
    with sync_playwright() as p:
        b, page, errors = launch(p, 1440, 900)
        wait_live(page)
        page.wait_for_timeout(1500)
        renderer = page.evaluate("""() => { const gl = document.createElement('canvas').getContext('webgl2');
            const e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e.UNMASKED_RENDERER_WEBGL); }""")
        res = page.evaluate("""async () => {
          const times = []; let last = performance.now(); const t0 = last; const dur = 20000;
          await new Promise(done => { function f(now) { times.push(now - last); last = now; const x = (now - t0) / dur;
            dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: 720 + Math.sin(now / 500) * 560, clientY: 450 + Math.cos(now / 700) * 160 }));
            if (x < 1) requestAnimationFrame(f); else done(); } requestAnimationFrame(f); });
          const d = times.slice(5).sort((a, b) => a - b); const mean = d.reduce((a, b) => a + b, 0) / d.length;
          return { frames: d.length, meanFps: +(1000 / mean).toFixed(1), p5Fps: +(1000 / d[Math.floor(d.length * 0.95)]).toFixed(1),
                   worstMs: +d[d.length - 1].toFixed(1), quality: window.__liquid.quality, fpsSeen: window.__liquid.fps };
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
            page.wait_for_timeout(5000)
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
                    "bytesAt5s": bytes_,
                    "liquidLiveAfter5s": live,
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
            page.wait_for_timeout(3000)
            r = page.evaluate("""async () => {
              const cv = document.getElementById('liquid-canvas'); const img = document.querySelector('.mark-img');
              const a = window.__liquid ? (window.__liquid.frame(0), 1) : 0;
              const snap = () => cv.width ? cv.toDataURL().length : 0;
              const s1 = snap(); await new Promise(r => setTimeout(r, 700)); const s2 = snap();
              return { cls: document.documentElement.className, liquid: !!window.__liquid, interactive: window.__liquid?.interactive ?? null,
                       imgOpacity: getComputedStyle(img).opacity, canvasOpacity: getComputedStyle(cv).opacity,
                       imgVisibleWidth: img.getBoundingClientRect().width };
            }""")
            # a loop would change frames between two screenshots; a still frame does not
            page.screenshot(path=str(OUT / f"calm-{name}-a.png"))
            page.wait_for_timeout(800)
            page.screenshot(path=str(OUT / f"calm-{name}-b.png"))
            a, bb = (
                (OUT / f"calm-{name}-a.png").read_bytes(),
                (OUT / f"calm-{name}-b.png").read_bytes(),
            )
            r["identicalScreenshots800ms"] = a == bb
            r["errors"] = errors
            res[name] = r
            b.close()
    print(json.dumps(res, indent=1))
    (OUT / "calm.json").write_text(json.dumps(res, indent=2))


{"shots": shots, "iou": iou, "drag": drag, "fps": fps, "lcp": lcp, "calm": calm}[MODE]()
