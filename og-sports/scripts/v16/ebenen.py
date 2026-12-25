"""python ebenen.py <url> <ordner> [webkit] : B1-B5 of docs/V16_ABNAHME.md. Opens every layer with a real tap, compares the visible words with v15 (tests/texts-v15.json), closes it three ways, checks focus, names, overflow, contrast; then reduced motion, no WebGL, no JavaScript.
With "webkit" the same walk plus page and centre checks in Playwright's WebKit: only a rough stand-in for Safari"""
import io, json, os, sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
url, OUT = sys.argv[1:3]; wk = "webkit" in sys.argv; os.makedirs(OUT, exist_ok=True); HERE = os.path.dirname(os.path.abspath(__file__)); PAIRS = json.load(open(os.path.join(HERE, "..", "..", "tests", "texts-v15.json"), encoding="utf-8"))
GPU = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"]; IDS = ["about-dialog", "fastr-dialog", "athletes-dialog", "contact-dialog", "imprint-dialog"]
norm = lambda s: " ".join(s.split()).lower(); GEO = "[document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth, scrollY, document.body.scrollTop]"
def lum(c): c = np.asarray(c, float) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4) @ np.array([.2126, .7152, .0722])
def contrast(pg, sel, d):
    boxes = pg.evaluate("s => [...document.querySelectorAll(s)].filter(e => e.checkVisibility() && e.textContent.trim() && !e.querySelector('*') && !e.closest('.pill, .button, input, legend, .skip, .contact-result, h1 .mark')).map(e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e).color.match(/[\\d.]+/g).map(Number); return { t: e.textContent.trim().slice(0, 24), r: [r.left, r.top, r.width, r.height], c, light: !!e.closest('label')?.querySelector('input:checked') }; }).filter(o => o.r[1] > 0 && o.r[1] + o.r[3] < innerHeight && !o.light)", sel)
    pg.add_style_tag(content=".ct * { color: transparent !important; } .ct .comet { visibility: hidden; }"); pg.evaluate("document.documentElement.classList.add('ct')"); im = np.asarray(Image.open(io.BytesIO(pg.screenshot())).convert("RGB")); pg.evaluate("document.documentElement.classList.remove('ct')"); w = {}
    for o in boxes:
        x, y, q, h = (int(v * d) for v in o["r"]); a = im[y:y + h, max(0, x):x + q].reshape(-1, 3)
        if len(a) < 9: continue
        bg = a[np.argmax(lum(a))]; al = o["c"][3] if len(o["c"]) > 3 else 1; w[o["t"]] = round(float((lum(np.array(o["c"][:3]) * al + bg * (1 - al)) + .05) / (lum(bg) + .05)), 1)
    return w
with sync_playwright() as p:
    out = {}; b = p.webkit.launch(executable_path=os.environ.get("WEBKIT")) if wk else p.chromium.launch(channel="chrome", headless=True, args=GPU)
    for w, h, d in ((320, 568, 2), (375, 667, 2), (390, 760, 2), (844, 390, 2), (820, 1180, 1), (1440, 900, 1)):
        touch = w < 1000; cx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=d, has_touch=touch, is_mobile=touch); pg = cx.new_page(); err = []; pg.on("pageerror", lambda e: err.append(str(e)[:300])); pg.on("console", lambda m: m.type == "error" and err.append(m.text[:200])); pg.goto(url)
        try: pg.wait_for_function("document.documentElement.matches('.lava-on, .stills')", timeout=40000)
        except Exception: err.append("weder Masse noch Standbild")
        r = {"masse": pg.evaluate("document.documentElement.className")}; tap = lambda s: pg.tap(s) if touch else pg.click(s); worst = {}; seen = {"de": "", "en": ""}; pg.wait_for_timeout(500); bad = []
        r["logo_mitte"] = pg.evaluate("(() => { const q = document.querySelector('.hero .mark').getBoundingClientRect(); return [q.left + q.width / 2 - innerWidth / 2, q.top + q.height / 2 - innerHeight / 2].map(v => +v.toFixed(2)); })()")
        for lang in ("de", "en"):
            if lang == "en": tap(".language")
            worst.update(contrast(pg, ".site-header *, .hero *, .footer *", d)); seen[lang] += " " + pg.evaluate("document.body.innerText") + " " + pg.evaluate("document.querySelector('.skip').textContent")
            for n, i in enumerate(IDS):
                sel = f".footer [data-dialog={i}]"; tap(sel); pg.wait_for_timeout(420); st = pg.evaluate("""i => { const d = document.getElementById(i), a = document.activeElement; return { offen: d.open, name: document.getElementById(d.getAttribute('aria-labelledby')).textContent.trim(), fokus_innen: d.contains(a), breit: d.scrollWidth - d.clientWidth, lang: d.scrollHeight - d.clientHeight }; }""", i)
                if not (st["offen"] and st["name"] and st["fokus_innen"] and st["breit"] <= 0): bad.append((lang, i, st))
                if i == "contact-dialog": pg.evaluate("document.querySelector('.contact-result').hidden = false; document.getElementById('draft-fallback').hidden = true")
                seen[lang] += " " + pg.evaluate("i => { const d = document.getElementById(i); return d.innerText + ' ' + [...d.querySelectorAll('.sr-only, legend')].map(e => e.textContent).join(' '); }", i); worst.update(contrast(pg, f"#{i} *", d))
                if i == "contact-dialog": pg.evaluate("document.querySelector('.contact-result').hidden = true")
                if lang == "de" and w in (375, 844, 1440): pg.screenshot(path=f"{OUT}/{'wk-' if wk else ''}{w}-{i}.png")
                if st["lang"] > 0: pg.evaluate("i => { document.getElementById(i).scrollTop = 200 }", i); r.setdefault("scrollt_innen", []).append(i)
                if n % 3 == 0: pg.keyboard.press("Escape")
                elif n % 3 == 1: tap(f"#{i} [data-close]")
                elif touch: pg.touchscreen.tap(w / 2, h - 14)
                else: pg.mouse.click(30, h / 2)
                pg.wait_for_timeout(120); z = pg.evaluate("i => [document.getElementById(i).open, document.activeElement?.dataset?.dialog === i, document.querySelectorAll('dialog[open]').length]", i)
                if z != [False, True, 0]: bad.append((lang, i, "schliessen", z))
                g = pg.evaluate(GEO)
                if any(g): bad.append((lang, i, "seite", g))
        if not touch:
            pg.keyboard.press("Tab"); ways = []
            for _ in range(9): ways.append(pg.evaluate("document.activeElement.textContent.trim().slice(0, 14)")); pg.keyboard.press("Tab")
            r["tab_folge"] = ways
        tap(".footer [data-dialog=about-dialog]"); pg.wait_for_timeout(200); tap("#about-dialog .pill"); pg.wait_for_timeout(200); r["schreib_uns_fuehrt_zu_kontakt"] = pg.evaluate("[document.getElementById('contact-dialog').open, document.getElementById('about-dialog').open]"); pg.keyboard.press("Escape")
        seen = {k: norm(v) for k, v in seen.items()}; r["texte_fehlen"] = [x for k, i in (("de", 0), ("en", 1)) for x in {q[i] for q in PAIRS} if norm(x) not in seen[k]]; r["kontrast_min"] = sorted(((v, k) for k, v in worst.items()))[:2]; r["maengel"] = bad; r["fehler"] = err; r["geo"] = pg.evaluate(GEO); pg.wait_for_timeout(300); pg.screenshot(path=f"{OUT}/{'wk-' if wk else ''}{w}-start.png"); out[f"{w}x{h}"] = r; cx.close(); print(f"{w}x{h}", json.dumps(r, ensure_ascii=False), flush=True)
    b.close()
    if not wk:
        for name, args, kw in (("ruhig", GPU, {"reduced_motion": "reduce"}), ("ohne_webgl", ["--disable-gpu", "--disable-3d-apis"], {}), ("ohne_js", GPU, {"java_script_enabled": False})):
            b = p.chromium.launch(channel="chrome", headless=True, args=args)
            for w, h in ((390, 760), (1440, 900)):
                pg = b.new_page(viewport={"width": w, "height": h}, **kw); req = []; pg.on("request", lambda q: req.append(q.url)); pg.goto(url); pg.wait_for_timeout(1500); pg.screenshot(path=f"{OUT}/{name}-{w}.png", full_page=name == "ohne_js")
                if name != "ohne_js": print(name, w, pg.evaluate("document.documentElement.className"), pg.evaluate(GEO), "lava geladen:", any("lava.js" in q for q in req))
                else: t = norm(pg.locator("body").inner_text()); print(name, w, "impressum sichtbar:", "fn 694755 z" in t, "texte:", all(norm(x) in t for x in ("Die richtigen Menschen,", "Gesehen werden.", "Wir laufen schnell.")))
                pg.close()
            b.close()
