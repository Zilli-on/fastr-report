"""python stills.py <url?capture> : site/assets/v13/logo.webp, the logo at rest for reduced motion and no WebGL (own rendering of lava.js)"""
import io, os, sys
import cv2, numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "site", "assets", "v13"); os.makedirs(OUT, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"])
    pg = b.new_page(viewport={"width": 1600, "height": 1000}, device_scale_factor=1.5); pg.goto(sys.argv[1]); pg.wait_for_function("window.__lava", timeout=30000); pg.wait_for_timeout(300)
    pg.add_style_tag(content=".site-header, .claim, footer { opacity: 0 !important; }"); pg.evaluate("__lava.advance(1)")
    x, y, w, h = pg.evaluate("__lava.box"); im = Image.open(io.BytesIO(pg.screenshot())).convert("RGB")
    c = im.crop([round(v * 1.5) for v in (x - .09 * w, y - .34 * h, x + 1.09 * w, y + 1.34 * h)]); c = c.resize((1500, round(1500 * c.height / c.width)), Image.LANCZOS)
    a = np.asarray(c).astype(float); k = np.clip((cv2.GaussianBlur(a.max(2), (0, 0), 1.2) - 56) / 40, 0, 1); bg = np.array([22, 20, 28.]); a = np.where(k[..., None] > 0, (a - bg * (1 - k[..., None])) / np.maximum(k[..., None], .02), 0)
    c = Image.fromarray(np.dstack([np.clip(a, 0, 255), k * 255]).astype(np.uint8), "RGBA")          # cut free: no box and no halo on the page
    c.save(os.path.join(OUT, "logo.webp"), quality=82, alpha_quality=70, method=6); print(c.size, os.path.getsize(os.path.join(OUT, "logo.webp"))); b.close()
