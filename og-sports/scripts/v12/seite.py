"""python seite.py <url> [a4] [lcp] [breiten] [kontrast] : A4, B2, B3, B4 of docs/V12_ABNAHME.md on the real page"""
import io, json, sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
url = sys.argv[1]; do = sys.argv[2:] or ["a4", "lcp", "breiten", "kontrast"]
GPU = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"]; out = {}
SECT = ("start", "verbindung", "fastr", "sportler", "du")
CENTER = "i => { const e = document.getElementById(i), r = e.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: 'instant' }) }"
def lin(c): c = np.asarray(c, float) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def lum(c): return lin(c) @ np.array([.2126, .7152, .0722])
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=GPU)
    if "a4" in do:
        pg = b.new_page(viewport={"width": 1440, "height": 900}); pg.goto(url); pg.wait_for_function("window.__lava"); pg.wait_for_timeout(5000); vals = []
        pg.evaluate("""() => { const c = document.getElementById('lava-canvas'), gl = c.getContext('webgl2'), S = 120; let last = null, t0 = 0, base = [], n = 0;
          window.__a4 = null; window.__arm = (x, y) => { window.__a4 = null; t0 = 0; base = []; last = null; const X = x * c.width / innerWidth - S / 2, Y = c.height - y * c.height / innerHeight - S / 2, buf = new Uint8Array(S * S * 4);
            addEventListener('pointermove', e => { t0 ||= e.timeStamp; }, { capture: true, once: true });
            (function f() { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(X, Y, S, S, gl.RGBA, gl.UNSIGNED_BYTE, buf); let d = 0; if (last) for (let i = 0; i < buf.length; i += 4) d += Math.abs(buf[i] - last[i]); last = buf.slice();
              if (!t0) base.push(d); else if (d > 2.2 * Math.max(...base.slice(-12))) { window.__a4 = performance.now() - t0; return; } if (t0 && performance.now() - t0 > 900) { window.__a4 = -1; return; } requestAnimationFrame(f); })(); }; }""")
        for k in range(8):
            q = pg.evaluate("""() => { const c = document.createElement('canvas'); c.width = 144; c.height = 90; return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => { const x = c.getContext('2d'); x.drawImage(document.getElementById('lava-canvas'), 0, 0, 144, 90); const d = x.getImageData(0, 0, 144, 90).data; let best = 0, at = [720, 300];
              for (let j = 15; j < 55; j++) for (let i = 20; i < 124; i++) { let s = 0; for (let v = -6; v <= 6; v += 3) for (let u = -6; u <= 6; u += 3) s += d[((j + v) * 144 + i + u) * 4 + 2] > 70 ? 1 : 0; if (s > best) { best = s; at = [i * 10, j * 10]; } } r(at); }))); }""")
            pg.mouse.move(q[0] - 200, q[1]); pg.wait_for_timeout(700); pg.evaluate("a => __arm(...a)", q); pg.wait_for_timeout(300)
            pg.mouse.move(q[0], q[1], steps=3); pg.wait_for_function("window.__a4 !== null", timeout=4000); vals.append(round(pg.evaluate("window.__a4"), 1)); pg.wait_for_timeout(1500)
        out["A4_ms"] = vals; pg.close()
    if "lcp" in do:
        r = []
        for _ in range(3):
            cx = b.new_context(viewport={"width": 375, "height": 812}, device_scale_factor=3, is_mobile=True, has_touch=True); pg = cx.new_page(); cd = cx.new_cdp_session(pg)
            cd.send("Network.enable"); cd.send("Network.emulateNetworkConditions", {"offline": False, "latency": 150, "downloadThroughput": 1.6e6 / 8, "uploadThroughput": 750e3 / 8}); cd.send("Emulation.setCPUThrottlingRate", {"rate": 4})
            pg.add_init_script("window.__l=[];new PerformanceObserver(l=>{for(const e of l.getEntries())__l.push([Math.round(e.startTime),e.element&&(e.element.className||e.element.tagName)])}).observe({type:'largest-contentful-paint',buffered:true});window.__c=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)__c+=e.value}).observe({type:'layout-shift',buffered:true})")
            pg.goto(url); pg.wait_for_function("window.__lava", timeout=30000); t = pg.evaluate("performance.now()"); pg.wait_for_timeout(5000)
            r.append({"lcp": pg.evaluate("__l.at(-1)"), "cls": round(pg.evaluate("__c"), 4), "lava_ms": round(t), "fps_cpu4x": round(pg.evaluate("__lava.fps"), 1)}); cx.close()
        out["B2"] = r
    if "breiten" in do:
        r = {}
        for w, h in ((320, 640), (375, 812), (768, 1024), (1440, 900)):
            pg = b.new_page(viewport={"width": w, "height": h}); errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type == "error" and errs.append(m.text)); pg.on("requestfailed", lambda q: errs.append(q.url))
            pg.goto(url); pg.wait_for_function("window.__lava"); over = 0
            for lang in range(2):
                for s in SECT: pg.evaluate(CENTER, s); pg.wait_for_timeout(250); over = max(over, pg.evaluate("Math.max(document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('[data-solid]')].map(e => e.getBoundingClientRect().right - innerWidth))"))
                pg.evaluate("document.querySelector('.language').click()")
            r[w] = {"ueberlauf_px": round(over, 1), "fehler": errs}; pg.close()
        out["B3"] = r
    if "kontrast" in do:
        r = {}
        for w, h, d in ((1440, 900, 1), (375, 812, 2)):
            pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=d, is_mobile=w < 768, has_touch=w < 768); pg.goto(url + ("&" if "?" in url else "?") + "capture"); pg.wait_for_function("window.__lava"); pg.evaluate("__lava.advance(8)")
            pg.add_style_tag(content=".ct [data-solid], .ct [data-solid] *, .ct .footer * { color: transparent !important; } .ct .brand img { opacity: 0; }")
            worst = {}
            for s in SECT:
                pg.evaluate(CENTER, s); pg.evaluate("__lava.advance(4)")
                for k in range(8):
                    if k >= 5:   # someone drags the mass straight across the words
                        pg.evaluate("""k => { const e = [...document.querySelectorAll('.part [data-solid]')].map(e => e.getBoundingClientRect()).filter(r => r.top > 0 && r.bottom < innerHeight)[0]; if (!e) return;
                          for (let i = 0; i <= 40; i++) { __lava.pointer(innerWidth * i / 40, k === 6 ? innerHeight * i / 40 : e.top + e.height / 2); __lava.advance(1 / 60); } __lava.pointer(0, 0, false); __lava.advance(.25); }""", k)
                    else: pg.evaluate("__lava.advance(1.7)")
                    boxes = pg.evaluate("""() => [...document.querySelectorAll('[data-solid]')].filter(e => !e.classList.contains('pill') && !e.classList.contains('brand')).map(e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return { n: e.textContent.trim().slice(0, 28), x: r.left, y: r.top, w: r.width, h: r.height, big: parseFloat(c.fontSize) >= 24 }; }).filter(o => o.y >= 0 && o.y + o.h <= innerHeight)""")
                    pg.evaluate("document.body.classList.add('ct')"); im = np.asarray(Image.open(io.BytesIO(pg.screenshot())).convert("RGB")); pg.evaluate("document.body.classList.remove('ct')")
                    for o in boxes:
                        a = im[int(o["y"] * d): int((o["y"] + o["h"]) * d), int(max(0, o["x"]) * d): int((o["x"] + o["w"]) * d)]
                        if not a.size: continue
                        L = lum(a); H2, W2 = (v // 4 * 4 for v in L.shape); m = L[:H2, :W2].reshape(H2 // 4, 4, W2 // 4, 4).mean((1, 3)).max(); c = (lum([240, 239, 234]) + .05) / (m + .05)
                        key = ("gezogen " if k >= 5 else "") + o["n"]; worst[key] = min(worst.get(key, 99), round(float(c), 1))
            r[w] = worst; pg.close()
        out["B4"] = r
    b.close()
print(json.dumps(out, ensure_ascii=False, indent=1))
