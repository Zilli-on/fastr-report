"""python wieder.py <url?capture> : A6 of docs/V17_ABNAHME.md. In the middle of the way home the hand comes back; how much of the picture further than 200 units from it changes per step, one step before and in the steps after"""
import json, sys
import numpy as np
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"])
    for w, h, d, T in ((390, 844, 2, "true"), (1440, 900, 1, "false")):
        pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=d); pg.goto(sys.argv[1]); pg.wait_for_function("window.__lava", timeout=60000); x, y, W, H = pg.evaluate("__lava.box"); U = W / 1156; out = []
        def mask(): r = pg.evaluate("__lava.mask(2)"); return np.frombuffer(r["m"].encode(), np.uint8).reshape(r["h"], r["w"]) == 49
        A = mask().sum()
        for wait in (1.5, 3, 4):
            pg.evaluate(f"for (let i = 0; i <= 60; i++) {{ __lava.pointer({x} + {W} * i / 60, {y + H * .35}, true, {T}); __lava.advance(1/60); }} __lava.pointer(0, 0, false); for (let i = 0; i < {wait} * 60; i++) __lava.advance(1/60);")
            X, Y = x + W * .3, y + H * .2; M = [mask()]
            for i in range(14):
                if i >= 6: pg.evaluate(f"__lava.pointer({X + (i - 6) * 6 * U}, {Y}, true, {T})")
                pg.evaluate("__lava.advance(1/60)"); M.append(mask())
            yy, xx = np.mgrid[0:M[0].shape[0], 0:M[0].shape[1]]; far = np.hypot(xx / d - X, yy / d - Y) > 200 * U; c = [float(((a ^ q) & far).sum() / A) for a, q in zip(M, M[1:])]
            out.append({"nach_s": wait, "vorher_max": round(max(c[:6]), 4), "nachher_max": round(max(c[6:]), 4)}); pg.evaluate("__lava.pointer(0, 0, false); __lava.advance(10)")
        print(w, json.dumps(out), flush=True); pg.close()
    b.close()
