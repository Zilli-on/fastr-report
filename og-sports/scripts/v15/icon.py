"""python icon.py <url?capture> <icon.svg> <out.png> : I1, I2 of docs/V15_ABNAHME.md. The pointer as the browser draws it, against the official SVG at the same size and place"""
import base64, io, json, sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
url, svg, out = sys.argv[1:4]
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"]); pg = b.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=2); pg.on("pageerror", lambda e: print("E", str(e)[:600])); pg.goto(url); pg.wait_for_function("window.__lava && window.__comet")
    r = pg.evaluate("""async svg => { const X = 700, Y = 700, R = 12.5, k = 2, c = document.createElement('canvas'), q = document.querySelector('.comet'); c.width = q.width; c.height = q.height;
      const i = new Image(); i.src = 'data:image/svg+xml;base64,' + svg; await i.decode(); const u = R / 40 * k; c.getContext('2d').drawImage(i, X * k - 156 * u, Y * k - 62 * u, 198 * u, 104 * u);
      const cut = v => { const d = v.getContext('2d').getImageData((X - 80) * k, (Y - 50) * k, 120 * k, 100 * k); let s = ''; for (const v of d.data) s += String.fromCharCode(v); return btoa(s); }, ref = cut(c), all = [];
      __comet.move(X, Y); __comet.fire = 0; __comet.advance(3); __comet.clean(); all.push(cut(q)); __comet.fire = 1; for (let n = 0; n < 40; n++) { __comet.advance(.13); __comet.clean(); all.push(cut(q)); } return { ref, all, w: 120 * k, h: 100 * k }; }""", base64.b64encode(open(svg, "rb").read()).decode()); b.close()
A = lambda s: np.frombuffer(base64.b64decode(s), np.uint8).reshape(r["h"], r["w"], 4); lime = lambda a: (a[..., 3] > 127) & (a[..., 1] > 127); ref = A(r["ref"])[..., 3] > 127; v = [float((lime(A(s)) & ref).sum() / (lime(A(s)) | ref).sum()) for s in r["all"]]
tile = [np.dstack([ref * 255] * 3).astype(np.uint8)] + [A(s)[..., :3] * (lime(A(s))[..., None]) for s in r["all"][:8]]; Image.fromarray(np.vstack([np.hstack(tile[i:i + 3]) for i in (0, 3, 6)])).resize((r["w"] * 6, r["h"] * 6), Image.LANCZOS).save(out)
print(json.dumps({"I1": round(v[0], 3), "I2_min": round(min(v[1:]), 3), "I2_mittel": round(float(np.mean(v[1:])), 3)}))
