"""python masse.py <url> [w h dpr] : A2-A7 of docs/V13_ABNAHME.md from the frontal silhouette (capture hook, simulated time)"""
import base64, io, json, math, sys
import cv2, numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
url = sys.argv[1]; w, h, dpr = (int(a) for a in (sys.argv[2:5] or (1440, 900, 1))); out = {"format": f"{w}x{h}@{dpr}"}
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"])
    pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=dpr, is_mobile=w < 768, has_touch=w < 768)
    pg.on("pageerror", lambda e: print("E", str(e)[:400])); pg.goto(url); pg.wait_for_function("window.__lava", timeout=30000); pg.wait_for_timeout(500)
    def mask(): r = pg.evaluate("__lava.mask()"); return np.frombuffer(r["m"].encode(), np.uint8).reshape(r["h"], r["w"]) == 49
    adv = lambda s: pg.evaluate(f"__lava.advance({s})")
    box = pg.evaluate("__lava.box")
    png = pg.evaluate("""async b => { const i = new Image(); i.src = '/assets/og-sports-white.svg'; await i.decode(); const q = document.querySelector('canvas'), k = q.width / innerWidth;
      const c = document.createElement('canvas'); c.width = q.width; c.height = q.height; c.getContext('2d').drawImage(i, ...b.map(v => v * k)); return c.toDataURL(); }""", box)
    svg = np.array(Image.open(io.BytesIO(base64.b64decode(png.split(",")[1]))))[..., 3] > 127
    k = svg.shape[1] / w; x0, y0, bw, bh = (v * k for v in box); U = bw / 1156; yy, xx = np.mgrid[0:svg.shape[0], 0:svg.shape[1]]
    iou = lambda m: float((m & svg).sum() / max(1, (m | svg).sum()))
    adv(2); rest = []
    for _ in range(40): rest.append(iou(mask())); adv(1.5)
    base = float(np.median(rest)); out["A2_iou_ruhe_median"] = round(base, 3); out["A7_iou_min_60s"] = round(min(rest), 3)
    opened, closed, curves = [], [], []
    for n, fx in enumerate((.26, .12, .40, .60, .84)):             # five straight strokes, 0.35 s each, slightly slanted
        adv(5); before = mask(); X = x0 / k + bw / k * fx; Y0, Y1 = (y0 - 50 * U) / k, (y0 + 268 * U) / k; lean = 22 * U / k * (-1) ** n; a = before.copy()
        # the screen point that hits the wanted place on the turned plane is found by the page itself; here the pointer path is measured back
        path = []
        for i in range(21):
            t = i / 20; pg.evaluate(f"__lava.pointer({X + lean * (2 * t - 1)},{Y0 + (Y1 - Y0) * t})"); path.append(pg.evaluate("__lava.hit()")); adv(1 / 60)
        pg.evaluate("__lava.pointer(0,0,false)"); adv(.1); m = mask()
        A, Z = np.array(path[0]) * k, np.array(path[-1]) * k; d = Z - A; L = np.hypot(*d); s = np.abs((xx - A[0]) * d[1] - (yy - A[1]) * d[0]) / L < 71 * U / 4
        zone = s & before & (yy < y0 + 226 * U); opened.append(round(1 - float((m & zone).sum() / zone.sum()), 2)); t, c = .1, []
        while t < 6:
            v = iou(m); c.append(round(v, 2))
            if v >= .95 * base: break
            adv(.1); t += .1; m = mask()
        closed.append(round(t, 1)); curves.append(c[::4])
    out["A3_offen"] = opened; out["A4_wieder_da_s"] = closed; out["kurven"] = curves
    adv(3); r = max(1, round(71 * U / 8)); K = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)); thin = lambda m: (lambda q: float(1 - (cv2.morphologyEx(q, cv2.MORPH_OPEN, K) & q).sum() / max(1, q.sum())))((m & (yy < y0 + 238 * U)).astype(np.uint8))
    out["A6_ruhe"] = round(thin(mask()), 3); vals = []
    for i in range(240):
        t = i / 60; pg.evaluate(f"__lava.pointer({(x0 + bw * (.5 + .42 * math.cos(t * 9))) / k},{(y0 + bh * (.4 + .55 * math.sin(t * 7))) / k})"); adv(1 / 60)
        if i % 12 == 11: vals.append(thin(mask()))
    out["A6_kreisen_mittel"] = round(float(np.mean(vals)), 3); out["A6_kreisen_max"] = round(max(vals), 3); b.close()
print(json.dumps(out))
