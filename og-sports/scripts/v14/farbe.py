"""python farbe.py <url?capture> : S1 and S2 of docs/V14_ABNAHME.md, Lab chroma of mass and background, L* inside the mark at rest (no pointer)"""
import io, json, sys
import cv2, numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"]); pg = b.new_page(viewport={"width": 1440, "height": 900}); pg.goto(sys.argv[1]); pg.wait_for_function("window.__lava"); C, G, L = [], [], []
    for _ in range(6):
        pg.evaluate("__lava.advance(4)"); a = np.asarray(Image.open(io.BytesIO(pg.screenshot())).convert("RGB")); r = pg.evaluate("__lava.mask(2)"); m = np.frombuffer(r["m"].encode(), np.uint8).reshape(r["h"], r["w"]) == 49
        lab = cv2.cvtColor(a.astype(np.float32) / 255, cv2.COLOR_RGB2LAB); c = np.hypot(lab[..., 1], lab[..., 2]); C.append(c[m]); G.append(c[~m][::7]); L.append(lab[..., 0][m & (np.arange(900)[:, None] < pg.evaluate("__lava.box[1]+__lava.box[3]*.76"))])
    C, G, L = map(np.concatenate, (C, G, L)); q = lambda v, k: round(float(np.percentile(v, k)), 1)
    print(json.dumps({"S1_masse_mittel_99": [round(float(C.mean()), 1), q(C, 99)], "S1_grund_mittel_99": [round(float(G.mean()), 1), q(G, 99)], "S2_L_5_50_95": [q(L, 5), q(L, 50), q(L, 95)]})); b.close()
