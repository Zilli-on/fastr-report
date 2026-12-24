"""python seite.py <url> [text] [breiten] [kontrast] [ruhig] [lcp] : B2-B5 of docs/V13_ABNAHME.md on the real page"""
import io, json, sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
url = sys.argv[1]; do = sys.argv[2:] or ["text", "breiten", "kontrast", "ruhig", "lcp"]; out = {}
GPU = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"]; SECT = ("start", "verbindung", "fastr", "sportler", "du")
CENTER = "i => { const e = document.getElementById(i), r = e.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: 'instant' }) }"
def lum(c): c = np.asarray(c, float) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4) @ np.array([.2126, .7152, .0722])
OVER = "Math.max(document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('[data-solid], .mark')].map(e => e.getBoundingClientRect().right - innerWidth))"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=GPU)
    if "text" in do:
        r = {}
        for w, h in ((375, 812), (820, 1180), (1440, 900)):
            pg = b.new_page(viewport={"width": w, "height": h}); pg.goto(url); pg.wait_for_function("window.__lava"); r[w] = pg.evaluate("""() => { const c = document.querySelector('.claim'), a = c.getBoundingClientRect(), m = document.querySelector('.hero .mark').getBoundingClientRect(), s = getComputedStyle(c);
              return { versatz_px: +((a.left + a.right - m.left - m.right) / 2).toFixed(2), abstand_px: Math.round(a.top - m.bottom), groesse: s.fontSize, logo_breite: Math.round(m.width) }; }"""); pg.close()
        out["B2_text"] = r
    if "breiten" in do:
        r = {}
        for w, h in ((320, 640), (375, 812), (820, 1180), (1440, 900)):
            pg = b.new_page(viewport={"width": w, "height": h}); errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type == "error" and errs.append(m.text)); pg.on("requestfailed", lambda q: errs.append(q.url)); pg.goto(url); pg.wait_for_function("window.__lava"); over = -999
            for _ in range(2):
                for s in SECT: pg.evaluate(CENTER, s); pg.wait_for_timeout(250); over = max(over, pg.evaluate(OVER))
                pg.evaluate("document.querySelector('.language').click()")
            r[w] = {"ueberlauf_px": round(over, 1), "fehler": errs}; pg.close()
        out["B3"] = r
    if "kontrast" in do:
        r = {}
        for w, h, d in ((1440, 900, 1), (820, 1180, 1), (375, 812, 2)):
            pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=d, is_mobile=w < 768, has_touch=w < 768); pg.goto(url + ("&" if "?" in url else "?") + "capture"); pg.wait_for_function("window.__lava")
            pg.add_style_tag(content=".ct [data-solid], .ct [data-solid] *, .ct .footer * { color: transparent !important; text-shadow: none !important; } .ct .brand img { opacity: 0; }"); worst = {}
            for s in SECT:
                pg.evaluate(CENTER, s); pg.evaluate("__lava.advance(3)")
                for k in range(6):
                    if k >= 3:   # someone drags the mass straight across the words
                        pg.evaluate("""k => { const e = [...document.querySelectorAll('.part [data-solid]')].map(e => e.getBoundingClientRect()).filter(r => r.top > 0 && r.bottom < innerHeight)[0], [bx, by, bw, bh] = __lava.box; if (!e) return;
                          for (let i = 0; i <= 30; i++) { const q = i / 30, sx = bx + bw * (.2 + .2 * k - .4), sy = by + bh * .2; __lava.pointer(sx + (e.left + e.width / 2 - sx) * q, sy + (e.top + e.height / 2 - sy) * q); __lava.advance(1 / 60); } __lava.pointer(0, 0, false); }""", k)
                    else: pg.evaluate("__lava.advance(1.7)")
                    boxes = pg.evaluate("""() => [...document.querySelectorAll('[data-solid]')].filter(e => !e.classList.contains('pill') && !e.classList.contains('brand')).map(e => { const r = e.getBoundingClientRect(); return { n: e.textContent.trim().slice(0, 28), x: r.left, y: r.top, w: r.width, h: r.height }; }).filter(o => o.y >= 0 && o.y + o.h <= innerHeight)""")
                    pg.evaluate("document.body.classList.add('ct')"); im = np.asarray(Image.open(io.BytesIO(pg.screenshot())).convert("RGB")); pg.evaluate("document.body.classList.remove('ct')")
                    for o in boxes:
                        a = im[int(o["y"] * d): int((o["y"] + o["h"]) * d), int(max(0, o["x"]) * d): int((o["x"] + o["w"]) * d)]
                        if a.shape[0] < 4 or a.shape[1] < 4: continue
                        L = lum(a); H2, W2 = (v // 4 * 4 for v in L.shape); m = L[:H2, :W2].reshape(H2 // 4, 4, W2 // 4, 4).mean((1, 3)).max(); c = (lum([240, 239, 234]) + .05) / (m + .05); key = ("gezogen " if k >= 3 else "") + o["n"]; worst[key] = min(worst.get(key, 99), round(float(c), 1))
            r[w] = {"kleinster": min(worst.values()), "claim": {k: v for k, v in worst.items() if "Greatness" in k}, "unter_4.5": {k: v for k, v in worst.items() if v < 4.5}}; pg.close()
        out["B4"] = r
    if "lcp" in do:
        r = []
        for _ in range(2):
            cx = b.new_context(viewport={"width": 375, "height": 812}, device_scale_factor=3, is_mobile=True, has_touch=True); pg = cx.new_page(); cd = cx.new_cdp_session(pg); cd.send("Network.enable"); cd.send("Network.emulateNetworkConditions", {"offline": False, "latency": 150, "downloadThroughput": 1.6e6 / 8, "uploadThroughput": 750e3 / 8}); cd.send("Emulation.setCPUThrottlingRate", {"rate": 4})
            pg.add_init_script("window.__l=0;new PerformanceObserver(l=>{for(const e of l.getEntries())__l=Math.round(e.startTime)}).observe({type:'largest-contentful-paint',buffered:true});window.__c=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)__c+=e.value}).observe({type:'layout-shift',buffered:true})")
            pg.goto(url); pg.wait_for_function("window.__lava", timeout=40000); t = pg.evaluate("performance.now()"); pg.wait_for_timeout(5000); r.append({"lcp_ms": pg.evaluate("__l"), "cls": round(pg.evaluate("__c"), 4), "lava_ms": round(t), "fps_cpu4x": round(pg.evaluate("__lava.fps"), 1)}); cx.close()
        out["LCP"] = r
    b.close()
    if "ruhig" in do:
        r = {}
        for name, args, rm in (("reduced", GPU, "reduce"), ("ohne_webgl", ["--disable-gpu", "--disable-3d-apis"], "no-preference")):
            b = p.chromium.launch(channel="chrome", headless=True, args=args); shots = []
            for w, h in ((1440, 900), (375, 812)):
                pg = b.new_page(viewport={"width": w, "height": h}, reduced_motion=rm); reqs = []; pg.on("request", lambda q: reqs.append(q.url)); pg.goto(url); pg.wait_for_timeout(1500)
                for s in SECT: pg.evaluate(CENTER, s); pg.wait_for_timeout(250); shots.append(Image.open(io.BytesIO(pg.screenshot())).convert("RGB"))
                r[f"{name}_{w}"] = {"standbild": pg.evaluate("document.documentElement.classList.contains('stills')"), "lava_geladen": any("lava.js" in q for q in reqs), "ueberlauf": pg.evaluate("document.documentElement.scrollWidth - innerWidth")}; pg.close()
            b.close(); sh = Image.new("RGB", (5 * 380, 238 + 412))
            for i, im in enumerate(shots): im = im.resize((380, 238) if i < 5 else (190, 412)); sh.paste(im, (i % 5 * 380, 0 if i < 5 else 238))
            sh.save(f"C:/Users/Fabien/og-sports-sources/v13-work/ruhig-{name}.jpg", quality=88)
        out["B5"] = r
print(json.dumps(out, ensure_ascii=False, indent=1))
