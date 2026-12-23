"""python scene.py <out.jpg> <url> [w h dpr] : six moments of one scene, 2 s apart (capture hook)"""
import io, sys
from PIL import Image
from playwright.sync_api import sync_playwright
out, url = sys.argv[1:3]; w, h, d = (int(a) for a in (sys.argv[3:6] or (1440, 900, 1)))
ims = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"])
    pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=d)
    pg.on("pageerror", lambda e: print("E", str(e)[:600])); pg.goto(url); pg.wait_for_function("window.__lava", timeout=20000); pg.wait_for_timeout(600)
    pg.evaluate("window.__lava.advance(9)")
    for i in range(6): ims.append(Image.open(io.BytesIO(pg.screenshot())).convert("RGB")); pg.evaluate("window.__lava.advance(2)")
    b.close()
tw = 660 if w > h else 330; th = round(tw * h / w); c = 3 if w > h else 6; sh = Image.new("RGB", (c * tw, -(-6 // c) * th))
for i, im in enumerate(ims): sh.paste(im.resize((tw, th), Image.LANCZOS), (i % c * tw, i // c * th))
sh.save(out, quality=88); ims[2].save(out.replace(".jpg", "-full.png"))
