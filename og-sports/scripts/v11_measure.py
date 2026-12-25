"""OG SPORTS v11 measurements: python scripts/v11_measure.py <base_url> <out_dir> <mode>

shots — 1440×900 and 390×844 (DPR 3): screenshots along the intro and into the loop (0.6 … 10 s), film state
        (classes, which clip plays, current time), overflow, JS errors/warnings; reduced motion (still image)
warp  — after the loop starts: a pointer drag through the mark (mouse at 1440, touch-like drag at 390 with 4× CPU);
        pull distance during and after release, fps of the warp canvas, frames before / during / after
lcp   — phone 390×844 (DPR 3), Slow 4G (400 kbit/s, 400 ms RTT) + CPU 4×, cold cache, 3 runs
"""

import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE, OUT, MODE = sys.argv[1].rstrip("/"), Path(sys.argv[2]), sys.argv[3]
OUT.mkdir(parents=True, exist_ok=True)
ARGS = [
    "--enable-gpu",
    "--ignore-gpu-blocklist",
    "--use-angle=d3d11",
    "--autoplay-policy=no-user-gesture-required",
]
STATE = """() => ({ cls: document.documentElement.className,
  clips: [...document.querySelectorAll('.film video')].map(v => ({ c: v.className, src: v.currentSrc.split('/').pop(), t: +v.currentTime.toFixed(2), paused: v.paused, hidden: v.hidden })),
  warp: window.__filmWarp ? { fps: +(__filmWarp.fps || 0).toFixed(1), pull: __filmWarp.pull } : null,
  overflow: document.documentElement.scrollWidth - innerWidth,
  claim: document.querySelector('.claim').textContent, title: document.title })"""


def launch(p, w, h, scale=1, mobile=False, extra=None):
    b = p.chromium.launch(channel="chrome", headless=True, args=ARGS)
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
    page.goto(BASE + "/", wait_until="load")
    return b, ctx, page, errors


def shots():
    res = {}
    with sync_playwright() as p:
        for name, w, h, s, m in (
            ("desk", 1440, 900, 1, False),
            ("phone", 390, 844, 3, True),
        ):
            b, ctx, page, errors = launch(p, w, h, s, m)
            t0 = page.evaluate("performance.now()")
            log = []
            for t in (0.6, 1.5, 2.5, 3.5, 4.5, 5.8, 7.0, 10.0):
                page.wait_for_function(
                    f"performance.now() - {t0} >= {t * 1000}", timeout=60000
                )
                page.screenshot(path=str(OUT / f"{name}-{t:04.1f}s.jpg"), quality=80)
                log.append({"t": t, **page.evaluate(STATE)})
            res[name] = {"timeline": log, "errors": errors}
            b.close()
        b, ctx, page, errors = launch(p, 1440, 900, extra={"reduced_motion": "reduce"})
        page.wait_for_timeout(2500)
        page.screenshot(path=str(OUT / "reduced.jpg"), quality=80)
        res["reduced"] = {
            **page.evaluate(STATE),
            "stillImg": page.evaluate("!!document.querySelector('.film img')"),
            "errors": errors,
        }
        b.close()
    print(json.dumps(res, indent=1))
    (OUT / "shots.json").write_text(json.dumps(res, indent=2))


def warp():
    res = {}
    with sync_playwright() as p:
        for name, w, h, s, m, cpu in (
            ("desk", 1440, 900, 1, False, 1),
            ("phone", 390, 844, 3, True, 4),
        ):
            b, ctx, page, errors = launch(p, w, h, s, m)
            if cpu > 1:
                ctx.new_cdp_session(page).send(
                    "Emulation.setCPUThrottlingRate", {"rate": cpu}
                )
            page.wait_for_function(
                "document.documentElement.classList.contains('film-warp')",
                timeout=60000,
            )
            page.wait_for_timeout(2500)
            r = page.evaluate(
                "document.querySelector('.mark-img').getBoundingClientRect().toJSON()"
            )
            y = r["top"] + r["height"] * 0.28
            x0, x1 = r["left"] + r["width"] * 0.15, r["left"] + r["width"] * 0.42
            page.screenshot(path=str(OUT / f"warp-{name}-before.jpg"), quality=80)
            trace = []
            cdp = ctx.new_cdp_session(page)
            touch = lambda kind, x, yy: cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [] if kind == "touchEnd" else [{"x": x, "y": yy}]})
            if m:
                touch("touchStart", x0, y)
            else:
                page.mouse.move(r["left"] - 40, y)
            for i in range(31):  # ~0.5 s drag to the right and a bit down
                xx, yy = x0 + (x1 - x0) * i / 30, y + r["height"] * 0.25 * i / 30
                touch("touchMove", xx, yy) if m else page.mouse.move(xx, yy)
                page.wait_for_timeout(16)
            page.wait_for_timeout(350)
            trace.append({"phase": "held", **page.evaluate(STATE)["warp"]})
            page.screenshot(path=str(OUT / f"warp-{name}-pull.jpg"), quality=80)
            if m:
                touch("touchEnd", 0, 0)
            else:
                page.mouse.move(
                    x1 + r["width"] * 0.6, y + r["height"] * 2
                )  # pulled too far: it lets go
            for dt in (250, 500, 1000, 2000, 3000):
                page.wait_for_timeout(dt - (trace[-1].get("_t", 0)))
                trace.append(
                    {"phase": f"+{dt}ms", "_t": dt, **page.evaluate(STATE)["warp"]}
                )
            page.screenshot(path=str(OUT / f"warp-{name}-after.jpg"), quality=80)
            page.wait_for_timeout(4000)
            res[name] = {
                "trace": trace,
                "fps5s": page.evaluate(STATE)["warp"]["fps"],
                "cpuThrottle": cpu,
                "errors": errors,
            }
            b.close()
    print(json.dumps(res, indent=1))
    (OUT / "warp.json").write_text(json.dumps(res, indent=2))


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
            trace = []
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
            page.wait_for_timeout(9000)
            entries = page.evaluate("window.__lcp")
            last = entries[-1] if entries else None
            out.append(
                {
                    "run": run + 1,
                    "lcpMs": round(last["t"]) if last else None,
                    "lcpElement": last["el"] if last else None,
                    "lcpUrl": last["url"] if last else None,
                    "state9s": page.evaluate(STATE),
                }
            )
            if run == 0:
                page.screenshot(path=str(OUT / "lcp-phone-view.jpg"), quality=80)
            b.close()
    print(json.dumps(out, indent=1))
    (OUT / "lcp-phone.json").write_text(json.dumps(out, indent=2))


{"shots": shots, "warp": warp, "lcp": lcp}[MODE]()
