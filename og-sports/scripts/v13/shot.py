"""python shot.py <out.jpg> <url> [w h dpr] : contact sheet (capture hook): rest, later, mouse left, mouse right, cut during, cut after, +.5 s, +1 s, +2 s, circling, after, tap"""
import io, math, sys
from PIL import Image
from playwright.sync_api import sync_playwright
out, url = sys.argv[1:3]; w, h, d = (int(a) for a in (sys.argv[3:6] or (1440, 900, 1))); ims = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"])
    pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=d, is_mobile=w < 768, has_touch=w < 768)
    pg.on("console", lambda m: print("C", m.text[:900])); pg.on("pageerror", lambda e: print("E", str(e)[:900]))
    pg.goto(url); pg.wait_for_function("window.__lava", timeout=20000); pg.wait_for_timeout(300)
    def s(): ims.append(Image.open(io.BytesIO(pg.screenshot())).convert("RGB"))
    adv = lambda t: pg.evaluate(f"__lava.advance({t})")
    def at(x, y, t=1 / 60): pg.evaluate(f"__lava.pointer({x},{y});__lava.advance({t})")
    off = lambda: pg.evaluate("__lava.pointer(0,0,false)")
    x0, y0, bw, bh = pg.evaluate("__lava.box")
    s(); adv(3); s()
    at(4, h * .5, 1.5); s(); off(); at(w - 4, h * .5, 1.5); s(); off(); adv(2)
    for i in range(16):
        at(x0 + bw * (.16 + .16 * i / 15), y0 + bh * (-.25 + 1.2 * i / 15))
        if i == 9: s()
    off(); adv(.1); s(); adv(.5); s(); adv(.6); s(); adv(1.2); s()
    for i in range(150):
        k = i / 60; at(x0 + bw * (.5 + .42 * math.cos(k * 7)), y0 + bh * (.4 + .55 * math.sin(k * 5.3)))
    s(); off(); adv(1); s(); adv(3)
    pg.evaluate(f"__lava.tap({x0 + bw * .75},{y0 + bh * .3})"); adv(.3); s()
    print(pg.evaluate("[__lava.stats(), __lava.bench(120)]")); b.close()
c = 3 if w > h else 6; tw = 800 if w > h else 330; th = round(tw * h / w); sh = Image.new("RGB", (c * tw, -(-len(ims) // c) * th))
for i, im in enumerate(ims): sh.paste(im.resize((tw, th), Image.LANCZOS), (i % c * tw, i // c * th))
sh.save(out, quality=90); ims[1].save(out.replace(".jpg", "-full.png")); ims[5].save(out.replace(".jpg", "-cut.png"))
