"""python quiet.py <out.jpg> <url> [w h] : the page with reduced motion (or WebGL off with 'nogl'): stills, all words, no loop"""
import io, sys
from PIL import Image
from playwright.sync_api import sync_playwright
out, url = sys.argv[1:3]; w, h = (int(a) for a in (sys.argv[3:5] or (1440, 900))); nogl = "nogl" in sys.argv
ims = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--disable-gpu", "--disable-3d-apis"] if nogl else [])
    pg = b.new_page(viewport={"width": w, "height": h}, reduced_motion="no-preference" if nogl else "reduce")
    reqs = []; pg.on("request", lambda r: reqs.append(r.url)); pg.on("pageerror", lambda e: print("E", str(e)[:400])); pg.goto(url); pg.wait_for_timeout(1200)
    for i in ("start", "verbindung", "fastr", "sportler", "du"):
        pg.evaluate("i => { const e = document.getElementById(i), r = e.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: 'instant' }) }", i); pg.wait_for_timeout(700)
        ims.append(Image.open(io.BytesIO(pg.screenshot())).convert("RGB"))
    print("stills class:", pg.evaluate("document.documentElement.classList.contains('stills')"), "lava.js loaded:", any("lava.js" in r for r in reqs)); b.close()
c = 3 if w > h else 5; tw = 660 if w > h else 390; th = round(tw * h / w); sh = Image.new("RGB", (c * tw, -(-5 // c) * th))
for i, im in enumerate(ims): sh.paste(im.resize((tw, th), Image.LANCZOS), (i % c * tw, i // c * th))
sh.save(out, quality=88)
