"""python page.py <out.jpg> <url> [w h dpr] : every section centred, as the visitor sees it (capture hook)"""
import io, sys
from PIL import Image
from playwright.sync_api import sync_playwright
out, url = sys.argv[1:3]; w, h, d = (int(a) for a in (sys.argv[3:6] or (1440, 900, 1)))
ims = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"])
    pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=d, has_touch=w < 768, is_mobile=w < 768)
    pg.on("pageerror", lambda e: print("E", str(e)[:600])); pg.on("console", lambda m: m.type in ("error", "warning") and print("C", m.text[:300]))
    pg.goto(url); pg.wait_for_function("window.__lava", timeout=20000); pg.wait_for_timeout(600)
    def s(): ims.append(Image.open(io.BytesIO(pg.screenshot())).convert("RGB"))
    s(); pg.evaluate("window.__lava.advance(9)"); s()
    for i in ("verbindung", "fastr", "sportler", "du"):
        pg.evaluate("""i => { const e = document.getElementById(i), r = e.getBoundingClientRect(), y0 = scrollY, y1 = scrollY + r.top + r.height / 2 - innerHeight / 2;
          for (let k = 1; k <= 60; k++) { scrollTo({ top: y0 + (y1 - y0) * k / 60, behavior: 'instant' }); __lava.advance(1 / 60); } __lava.advance(5); }""", i); s()
        if i in ("verbindung", "fastr"): pg.evaluate("__lava.advance(2.5)"); s()
    b.close()
c = 2 if w > h else 8; tw = 1980 // c; th = round(tw * h / w); sh = Image.new("RGB", (c * tw, -(-len(ims) // c) * th))
for i, im in enumerate(ims): sh.paste(im.resize((tw, th), Image.LANCZOS), (i % c * tw, i // c * th))
sh.save(out, quality=88)
