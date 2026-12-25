"""python zeiger.py <url> <out-folder> [laden] : K2-K7, L1 of docs/V14_ABNAHME.md on the real page with real mouse and touch events"""
import io, json, math, os, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright
url, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True); GPU = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"]; out = {}
def sheet(ims, name, c, size): sh = Image.new("RGB", (c * size[0], -(-len(ims) // c) * size[1])); [sh.paste(m.resize(size, Image.LANCZOS), (i % c * size[0], i // c * size[1])) for i, m in enumerate(ims)]; sh.save(os.path.join(OUT, name), quality=90)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=GPU); pg = b.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=1); err = []; pg.on("pageerror", lambda e: err.append(str(e)))
    pg.goto(url); pg.wait_for_function("window.__lava && window.__comet"); pg.wait_for_timeout(500); cap = lambda x, y, w=300, h=200: Image.open(io.BytesIO(pg.screenshot(clip={"x": max(0, min(1440 - w, x - w / 2)), "y": max(0, min(900 - h, y - h / 2)), "width": w, "height": h}))).convert("RGB")
    # K2: in every frame, after the comet has drawn: where was the last reported mouse position?
    pg.evaluate("""() => { window.__k = []; let l = null, prev = null; addEventListener('pointermove', e => { l = [e.clientX, e.clientY, e.timeStamp]; }); (function f() { requestAnimationFrame(f); queueMicrotask(() => { const d = __comet.drawn; if (l && prev && (l[0] !== prev[0] || l[1] !== prev[1])) __k.push([Math.hypot(d[0] - l[0], d[1] - l[1]), Math.hypot(d[0] - prev[0], d[1] - prev[1]), performance.now() - l[2]]); prev = l; }); })(); }""")
    for i in range(240): pg.mouse.move(720 + 500 * math.sin(i / 14), 450 + 280 * math.cos(i / 9))
    k = pg.evaluate("__k"); out["K2"] = {"bilder_mit_bewegung": len(k), "kopf_gegen_letzte_maus_px_max": round(max(a[0] for a in k), 2), "bilder_mit_abstand_0": sum(a[0] < .01 for a in k)}
    out["cursor_body"] = pg.evaluate("getComputedStyle(document.body).cursor")
    I = []
    pg.mouse.move(700, 640); pg.wait_for_timeout(1500)
    for _ in range(4): I.append(cap(720, 620)); pg.wait_for_timeout(230)          # flicker at rest
    sheet(I, "ruhe.jpg", 4, (450, 300)); I = []
    def over(sel, n=0):
        e = pg.locator(sel).nth(n); e.scroll_into_view_if_needed(); pg.wait_for_timeout(500); r = e.bounding_box(); x, y = r["x"] + r["width"] / 2, r["y"] + r["height"] / 2; pg.mouse.move(x - 90, y + 60); pg.mouse.move(x, y, steps=12); pg.wait_for_timeout(900); I.append(cap(x, y)); return pg.evaluate("__comet.mode")
    out["K4_modus"] = [over(".language"), over(".header-actions button", 1), over(".brand"), over(".pill.lime"), over(".you .pill"), over(".footer-links button", 0)]
    pg.locator(".you .pill").click(); pg.wait_for_timeout(500)
    out["K4_dialog"] = [over(".contact-types label", 1), over(".button"), over("#contact-dialog .close-button")]
    r = pg.locator("#contact-dialog h2").bounding_box(); pg.mouse.move(r["x"] + r["width"] + 40, r["y"] + 20, steps=8); pg.wait_for_timeout(700); I.append(cap(r["x"] + r["width"] + 40, r["y"] + 20))
    r = pg.locator("#contact-name").bounding_box(); pg.mouse.move(r["x"] + 120, r["y"] + 20, steps=8); pg.wait_for_timeout(900); I.append(cap(r["x"] + 120, r["y"] + 20)); out["K5"] = {"cursor": pg.evaluate("[getComputedStyle(document.getElementById('contact-name')).cursor, getComputedStyle(document.getElementById('contact-message')).cursor]"), "komet_sichtbar": round(pg.evaluate("__comet.head[2]"), 3)}
    pg.keyboard.press("Tab"); pg.keyboard.press("Tab"); pg.wait_for_timeout(300); r = pg.locator(".button").bounding_box(); I.append(cap(r["x"] + 90, r["y"] + 20)); out["K5"]["fokus"] = pg.evaluate("[document.activeElement.className, getComputedStyle(document.activeElement).outline]")
    sheet(I, "bedienen.jpg", 4, (450, 300)); out["fehler"] = err; pg.close()
    # K7: a finger
    cx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True); pg = cx.new_page(); pg.goto(url); pg.wait_for_function("window.__lava && window.__comet"); cd = cx.new_cdp_session(pg); pg.wait_for_timeout(500); I = []
    t = lambda k, x=0, y=0: cd.send("Input.dispatchTouchEvent", {"type": k, "touchPoints": [] if k == "touchEnd" else [{"x": x, "y": y}]}); s = lambda: I.append(Image.open(io.BytesIO(pg.screenshot())).convert("RGB"))
    y0 = pg.evaluate("__lava.box[1]"); t("touchStart", 50, y0 + 40); s(); out["K7_nur_beruehrt"] = round(pg.evaluate("__comet.head[2]"), 2)
    for i in range(26): t("touchMove", 50 + i * 9, y0 + 40 + 24 * math.sin(i / 4)); pg.wait_for_timeout(12); (i in (10, 25)) and s()
    out["K7_beim_ziehen"] = [round(v, 2) for v in pg.evaluate("__comet.head")]; t("touchEnd"); t1 = time.time(); s(); pg.wait_for_function("__comet.head[2] < .01 && __comet.drops === 0", timeout=6000); out["K7_weg_nach_s"] = round(time.time() - t1, 2); s(); out["K7_cursor_klasse"] = pg.evaluate("document.documentElement.classList.contains('comet-on')"); sheet(I, "finger.jpg", 5, (260, 563)); cx.close()
    # L1: the file hangs, fails, or the first request hangs only once
    if "laden" in sys.argv:
        for name in ("haengt", "fehlt", "haengt_einmal", "schrift_haengt"):
            pg = b.new_page(viewport={"width": 1440, "height": 900})
            if name == "fehlt": pg.route("**/lava.js*", lambda r: r.abort())
            elif name == "schrift_haengt": pg.route("**/og-app.svg", lambda r: None); pg.route("**/*.woff2", lambda r: None)
            elif name == "haengt": pg.route("**/lava.js*", lambda r: None)
            else: pg.route("**/lava.js*", lambda r: r.continue_() if "again" in r.request.url else None)
            t1 = time.time(); pg.goto(url, wait_until="commit"); pg.wait_for_function("document.documentElement.matches('.stills, .lava-on')", timeout=20000); out["L1_" + name] = [round(time.time() - t1, 1), pg.evaluate("document.documentElement.className")]; pg.close()
    b.close()
    # K6
    for name, args, rm in (("reduced", GPU, "reduce"), ("ohne_webgl", ["--disable-gpu", "--disable-3d-apis"], "no-preference")):
        b = p.chromium.launch(channel="chrome", headless=True, args=args); pg = b.new_page(viewport={"width": 1440, "height": 900}, reduced_motion=rm); pg.goto(url); pg.wait_for_timeout(1200); pg.mouse.move(500, 500); pg.mouse.move(600, 520, steps=5)
        out["K6_" + name] = pg.evaluate("[getComputedStyle(document.body).cursor, !!window.__comet, document.documentElement.className]"); b.close()
print(json.dumps(out, ensure_ascii=False, indent=1))
