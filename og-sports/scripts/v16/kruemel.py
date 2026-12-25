"""python kruemel.py <url?capture> [w h dpr] : C4 and C10 frame by frame and repeatable: 6 wild ways over O and G, every second simulated frame checked for free crumbs; the width of the slit right behind the hand at 4 places"""
import json, math, sys
import cv2, numpy as np
from playwright.sync_api import sync_playwright
url = sys.argv[1]; w, h, d = (int(a) for a in ([v for v in sys.argv[2:5] if v.isdigit()] or (375, 667, 2))); T = "true" if w < 1000 else "false"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"]); pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=d); pg.goto(url); pg.wait_for_function("window.__lava"); x0, y0, bw, bh = pg.evaluate("__lava.box"); U = bw / 1156
    pg.evaluate("""() => { const [x, y, w, h] = __lava.box, k = document.getElementById('lava-canvas').width / innerWidth; window.G = () => { const r = __lava.mask(2), X = Math.max(0, (x - 8) * k | 0), Y = Math.max(0, (y - 8) * k | 0), W = Math.min(r.w - X, (w + 16) * k | 0), H = (h * .757 + 8) * k | 0; let s = ''; for (let j = 0; j < H; j++) s += r.m.substr((Y + j) * r.w + X, W); return [W, H, s, X, Y, k]; }; }""")
    def og(): W, H, s, *r = pg.evaluate("G()"); return (np.frombuffer(s.encode(), np.uint8).reshape(H, W) == 49).astype(np.uint8), r
    R, (X, Y, k) = og(); worst, count, n = 0, 0, 0
    for run, (cx, cy, rx, ry, sp) in enumerate(((290, 112, 210, 85, .14), (290, 112, 210, 85, .05), (290, 112, 120, 60, .33), (860, 112, 230, 85, .14), (860, 112, 150, 70, .3), (580, 112, 520, 95, .11))):
        for i in range(120):
            a = i * sp; pg.evaluate(f"__lava.pointer({x0 + U * (cx + rx * math.cos(a))},{y0 + U * (cy + ry * math.sin(a * (1 if run != 5 else 2.7)))},true,{T});__lava.advance(1/60)")
            if i % 2: continue
            m, _ = og(); st = cv2.connectedComponentsWithStats(m, connectivity=8)[2][1:, 4]; z = st[(st < .015 * R.sum()) & (st > 6)]; n += 1; count += len(z) > 0; len(z) and "-v" in sys.argv and cv2.imwrite(f"{sys.argv[-1]}/k{run}-{i}.png", m * 255); worst = max(worst, int(z.max()) if len(z) else 0)
        pg.evaluate("__lava.pointer(0,0,false);__lava.advance(2)")
    gap = []
    for sx in (240, 420, 720, 900):
        for i in range(12): pg.evaluate(f"__lava.pointer({x0 + U * sx},{y0 + U * (-40 + 118 * i / 11)},true,{T});__lava.advance(1/60)")
        m, _ = og(); y = round((y0 + 34 * U) * k - Y); gap.append(round(float((R[y].astype(int) - m[y] > 0).sum()) / k / U, 1)); pg.evaluate("__lava.pointer(0,0,false);__lava.advance(2)")
    print(json.dumps({"bilder": n, "bilder_mit_kruemel": count, "groesster_px": worst, "C10_spalt_einheiten": gap})); b.close()
