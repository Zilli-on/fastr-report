"""python page.py <out.jpg> <url> [w h dpr] : every section centred and one moment on the way to the next (capture hook)"""
import io, sys
from PIL import Image
from playwright.sync_api import sync_playwright
out, url = sys.argv[1:3]; w, h, d = (int(a) for a in (sys.argv[3:6] or (1440, 900, 1))); ims = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"])
    pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=d, has_touch=w < 1000, is_mobile=w < 1000)
    pg.on("pageerror", lambda e: print("E", str(e)[:600])); pg.goto(url); pg.wait_for_function("window.__lava", timeout=30000); pg.wait_for_timeout(300)
    def s(): ims.append(Image.open(io.BytesIO(pg.screenshot())).convert("RGB"))
    pg.evaluate("__lava.advance(3)"); s()
    for i in ("verbindung", "fastr", "sportler", "du"):
        for part in (.5, 1):
            pg.evaluate("""([i, part]) => { const e = document.getElementById(i), r = e.getBoundingClientRect(), y0 = scrollY, y1 = scrollY + (r.top + r.height / 2 - innerHeight / 2) * part;
              for (let k = 1; k <= 36; k++) { scrollTo({ top: y0 + (y1 - y0) * k / 36, behavior: 'instant' }); __lava.advance(1 / 60); } if (part === 1) __lava.advance(3); }""", [i, part]); s()
    b.close()
c = 3 if w > h else 9; tw = 520 if w > h else 200; th = round(tw * h / w); sh = Image.new("RGB", (c * tw, -(-len(ims) // c) * th))
for i, im in enumerate(ims): sh.paste(im.resize((tw, th), Image.LANCZOS), (i % c * tw, i // c * th))
sh.save(out, quality=90)
