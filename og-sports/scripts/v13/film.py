"""python film.py <out.jpg> <url> [w h dpr] : what a visitor does in 14 s, as 20 frames in time order (the ring is the pointer; capture hook)"""
import io, math, sys
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
out, url = sys.argv[1:3]; w, h, d = (int(a) for a in (sys.argv[3:6] or (1440, 900, 1))); ims = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"])
    pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=d, is_mobile=w < 768, has_touch=w < 768); pg.on("pageerror", lambda e: print("E", str(e)[:400]))
    pg.goto(url); pg.wait_for_function("window.__lava", timeout=30000); pg.wait_for_timeout(300); x0, y0, bw, bh = pg.evaluate("__lava.box")
    pt = [None]
    def s():
        im = Image.open(io.BytesIO(pg.screenshot())).convert("RGB")
        if pt[0]: x, y = (v * d for v in pt[0]); ImageDraw.Draw(im).ellipse((x - 11 * d, y - 11 * d, x + 11 * d, y + 11 * d), outline="white", width=2 * d)
        ims.append(im)
    def at(x, y): pt[0] = (x, y); pg.evaluate(f"__lava.pointer({x},{y});__lava.advance(1/60)")
    def off(): pt[0] = None; pg.evaluate("__lava.pointer(0,0,false)")
    adv = lambda t: pg.evaluate(f"__lava.advance({t})")
    adv(1); s(); adv(2.5); s()
    for i in range(70): at(w * .03 + w * .94 * i / 69, h * .93); (i in (12, 69)) and s()      # looks around under the mark
    off(); adv(.3)
    for i in range(26): at(x0 + bw * (.70 - .10 * i / 25), y0 + bh * (-.3 + 1.3 * i / 25)); (i in (13, 25)) and s()   # one cut
    off(); adv(.25); s(); adv(.45); s(); adv(.6); s(); adv(1.4); s()
    for i in range(90): at(x0 + bw * (.05 + .9 * i / 89), y0 + bh * (.33 + .22 * math.sin(i / 11))); (i in (30, 60, 89)) and s()   # slowly along it
    off(); adv(.5); s(); adv(2); s()
    for i in range(130): at(x0 + bw * (.5 + .42 * math.cos(i / 60 * 9)), y0 + bh * (.4 + .55 * math.sin(i / 60 * 7))); (i in (40, 85, 129)) and s()   # fast circling
    off(); adv(.6); s(); adv(1); s(); adv(1.6); s(); b.close()
c = 4 if w > h else 7; tw = 480 if w > h else 270; th = round(tw * h / w); sh = Image.new("RGB", (c * tw, -(-len(ims) // c) * th))
for i, im in enumerate(ims): sh.paste(im.resize((tw, th), Image.LANCZOS), (i % c * tw, i // c * th))
sh.save(out, quality=91); ims[1].save(out.replace(".jpg", "-ruhe.png"))
