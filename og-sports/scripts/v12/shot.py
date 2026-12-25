"""python shot.py <out.jpg> <url> [w h dpr] : contact sheet of the lamp (capture hook): opening, free, glide, after, tap"""
import sys, io
from PIL import Image
from playwright.sync_api import sync_playwright
out, url = sys.argv[1:3]; w, h, d = (int(a) for a in (sys.argv[3:6] or (1440, 900, 1)))
ARGS = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"]
ims = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=ARGS)
    pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=d)
    pg.on("console", lambda m: print("C", m.text[:600])); pg.on("pageerror", lambda e: print("E", str(e)[:600]))
    pg.goto(url); pg.wait_for_function("window.__lava", timeout=20000); pg.wait_for_timeout(1200)
    def s(): ims.append(Image.open(io.BytesIO(pg.screenshot())).convert("RGB"))
    A = "window.__lava.advance(%s)"
    s(); pg.evaluate(A % 2.0); s(); pg.evaluate(A % 1.5); s(); pg.evaluate(A % 8); s()
    for i in range(46):
        x, y = w * (.1 + .8 * i / 45), h * (.5 + .22 * __import__('math').sin(i / 9))
        pg.evaluate(f"window.__lava.pointer({x},{y}); window.__lava.advance(1/60)")
        if i in (24, 45): s()
    pg.evaluate("window.__lava.pointer(0,0,false)")
    pg.evaluate(A % .8); s(); pg.evaluate(A % 1.7); s()
    pg.evaluate(f"window.__lava.tap({w*.5},{h*.5}); window.__lava.advance(.3)"); s()
    print(pg.evaluate("[window.__lava.stats(), window.__lava.bodies()]")); b.close()
c = 3; tw = 660 if w > h else 330; th = round(tw * h / w); sh = Image.new("RGB", (c * tw, -(-len(ims) // c) * th))
for i, im in enumerate(ims): sh.paste(im.resize((tw, th), Image.LANCZOS), (i % c * tw, i // c * th))
sh.save(out, quality=88); ims[3].save(out.replace(".jpg", "-full.png"))
