"""python stills.py <url?capture> : site/assets/v15/logo.webp, the silver logo at rest for reduced motion and no WebGL (own rendering of lava.js, cut free with its own hit mask)"""
import io, os, sys
import cv2, numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "site", "assets", "v15"); os.makedirs(OUT, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"])
    pg = b.new_page(viewport={"width": 1600, "height": 1000}, device_scale_factor=1.5); pg.goto(sys.argv[1]); pg.wait_for_function("window.__lava", timeout=30000); pg.wait_for_timeout(300)
    pg.add_style_tag(content=".site-header, .claim, footer, .comet { opacity: 0 !important; }"); pg.evaluate("__lava.advance(1)")
    x, y, w, h = pg.evaluate("__lava.box"); im = Image.open(io.BytesIO(pg.screenshot())).convert("RGB")
    r = pg.evaluate("__lava.mask(2)"); m = (np.frombuffer(r["m"].encode(), np.uint8).reshape(r["h"], r["w"]) == 49).astype(np.uint8); assert (r["w"], r["h"]) == im.size, (r["w"], r["h"], im.size)
    k = np.clip(cv2.GaussianBlur(cv2.erode(m, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), .8), 0, 1)
    c = Image.fromarray(np.dstack([np.asarray(im), (k * 255).astype(np.uint8)]), "RGBA").crop([round(v * 1.5) for v in (x - .09 * w, y - .34 * h, x + 1.09 * w, y + 1.34 * h)])
    c = c.resize((1500, round(1500 * c.height / c.width)), Image.LANCZOS); f = os.path.join(OUT, "logo.webp"); c.save(f, quality=84, alpha_quality=80, method=6); print(c.size, os.path.getsize(f)); b.close()
