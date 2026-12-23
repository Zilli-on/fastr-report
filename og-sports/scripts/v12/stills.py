"""python stills.py <url?capture> : the still of every section (own rendering of lava.js), words and logo hidden but in place"""
import io, os, sys
from PIL import Image
from playwright.sync_api import sync_playwright
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "site", "assets", "v12"); os.makedirs(OUT, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"])
    for suffix, w, h, d in (("", 1440, 900, 1), ("-phone", 390, 844, 2)):
        for name, sec in (("connect", "verbindung"), ("run", "fastr"), ("seen", "sportler"), ("mark", "du")):
            pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=d, is_mobile=w < 768, has_touch=w < 768)
            pg.goto(sys.argv[1]); pg.wait_for_function("window.__lava", timeout=20000); pg.wait_for_timeout(400)
            pg.add_style_tag(content="main, header, footer { opacity: 0 !important; }")
            pg.evaluate("""id => { const e = document.getElementById(id), m = e.querySelector('.mark-img'); if (m) __lava.solid(m); __lava.bare(true); __lava.open(0);
              const r = e.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: 'instant' }); __lava.advance(16); }""", sec)
            im = Image.open(io.BytesIO(pg.screenshot())).convert("RGB")
            if d > 1: im = im.resize((585, 1266), Image.LANCZOS)
            im.save(os.path.join(OUT, f"{name}{suffix}.webp"), quality=80, method=6); pg.close()
    b.close()
