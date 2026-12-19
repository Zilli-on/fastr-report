"""OG SPORTS v7 measurements: python scripts/v7_perf.py <base_url> <out_dir> [fps|lcp|calm]

fps  — desktop 1440×900 on the real GPU (headless Chrome, ANGLE/D3D11): rAF frame times while the film is scrolled
        end to end in 24 s with pointer movement; reports mean fps, 5th-percentile fps and the longest frame.
lcp  — phone 390×844 (DPR 3), Slow 4G (400 kbit/s, 400 ms RTT) + CPU 4×, cold cache; LCP from PerformanceObserver.
calm — reduced motion and no-WebGL: the film must not start, the stills and every text must be visible.
"""

import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE, OUT, MODE = sys.argv[1].rstrip("/"), Path(sys.argv[2]), sys.argv[3]
OUT.mkdir(parents=True, exist_ok=True)
ARGS = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"]


def fps():
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", headless=True, args=ARGS)
        page = b.new_page(viewport={"width": 1440, "height": 900})
        page.goto(BASE + "/", wait_until="load")
        page.wait_for_function("window.__film && window.__film.live", timeout=60000)
        page.wait_for_timeout(1500)
        renderer = page.evaluate("""() => { const gl = document.createElement('canvas').getContext('webgl2');
            const e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e.UNMASKED_RENDERER_WEBGL); }""")
        res = page.evaluate("""async () => {
          const end = document.getElementById('welt').getBoundingClientRect().top + scrollY - innerHeight;
          const times = []; let last = performance.now(); const t0 = last; const dur = 24000;
          await new Promise(done => { function f(now) { times.push(now - last); last = now; const x = (now - t0) / dur;
            scrollTo({ top: Math.round(Math.min(1, x) * end), behavior: 'instant' });
            dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: 720 + Math.sin(now / 700) * 500, clientY: 450 + Math.cos(now / 900) * 300 }));
            if (x < 1) requestAnimationFrame(f); else done(); } requestAnimationFrame(f); });
          const d = times.slice(5).sort((a, b) => a - b); const mean = d.reduce((a, b) => a + b, 0) / d.length;
          return { frames: d.length, meanFps: +(1000 / mean).toFixed(1), p5Fps: +(1000 / d[Math.floor(d.length * 0.95)]).toFixed(1), worstMs: +d[d.length - 1].toFixed(1), adapt: window.__film.adaptFps ?? null };
        }""")
        res["renderer"] = renderer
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
            page.wait_for_timeout(4000)
            entries = page.evaluate("window.__lcp")
            bytes_ = page.evaluate(
                "performance.getEntriesByType('resource').reduce((a, r) => a + (r.transferSize || 0), 0) + (performance.getEntriesByType('navigation')[0]?.transferSize || 0)"
            )
            live = page.evaluate("!!(window.__film && window.__film.live)")
            last = entries[-1] if entries else None
            out.append(
                {
                    "run": run + 1,
                    "lcpMs": round(last["t"]) if last else None,
                    "lcpElement": last["el"] if last else None,
                    "lcpUrl": last["url"] if last else None,
                    "bytesAtLoad": bytes_,
                    "filmLiveAfter4s": live,
                }
            )
            if run == 0:
                page.screenshot(path=str(OUT / "lcp-phone-first-view.png"))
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
            b = p.chromium.launch(channel="chrome", headless=True, args=args)
            ctx = b.new_context(viewport={"width": 1440, "height": 900}, **opts)
            page = ctx.new_page()
            page.goto(BASE + "/", wait_until="load")
            page.wait_for_timeout(2500)
            r = page.evaluate("""() => ({ cls: document.documentElement.className,
              stageShown: getComputedStyle(document.querySelector('.stage')).display !== 'none',
              stillsShown: [...document.querySelectorAll('.scene-still')].filter(f => f.getBoundingClientRect().height > 50).length,
              titlesVisible: [...document.querySelectorAll('[data-film="title"]')].filter(t => t.getBoundingClientRect().width > 50).length })""")
            page.evaluate(
                "document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager')"
            )
            page.wait_for_timeout(1500)
            page.screenshot(path=str(OUT / f"calm-{name}.png"), full_page=True)
            res[name] = r
            b.close()
    print(json.dumps(res))
    (OUT / "calm.json").write_text(json.dumps(res, indent=2))


{"fps": fps, "lcp": lcp, "calm": calm}[MODE]()
