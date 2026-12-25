"""python schnitte.py <url?capture> <out-folder> [w h dpr] : L1, L2, L4 of docs/V15_ABNAHME.md. Five cuts, 12 frames each (4 on the way, 8 while it flows back), one sheet per cut, plus thin share and the small letters against rest"""
import io, json, os, sys
import cv2, numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
url, OUT = sys.argv[1:3]; w, h, d = (int(a) for a in (sys.argv[3:6] or (1440, 900, 1))); os.makedirs(OUT, exist_ok=True); res = {}
CUTS = {"waagrecht": (.80, [(-.05, .36), (1.05, .36)]), "schraeg": (.70, [(-.05, -.30), (1.05, .50)]), "senkrecht": (.35, [(.27, -.35), (.25, 1.05)]), "schnell": (.12, [(.95, -.25), (.10, .85)]),
        "zickzack": (1.5, [(-.02, .1), (.18, .7), (.34, 0), (.52, .7), (.68, 0), (.84, .7), (1.02, .1)])}
AFTER = (.05, .10, .15, .15, .15, .20, .30, .50)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"])
    pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=d, is_mobile=w < 768, has_touch=w < 768); pg.on("pageerror", lambda e: print("E", str(e)[:900])); pg.goto(url); pg.wait_for_function("window.__lava && window.__comet", timeout=40000); pg.wait_for_timeout(300)
    pg.evaluate("__lava.advance(2)"); x0, y0, bw, bh = pg.evaluate("__lava.box"); U = bw / 1156 * d; tl = 71 * U / 8; K = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * max(1, round(tl)) + 1,) * 2)
    cut_y = round((y0 + bh * 238 / 313) * d)
    def mask(): r = pg.evaluate("__lava.mask()"); return (np.frombuffer(r["m"].encode(), np.uint8).reshape(r["h"], r["w"]) == 49).astype(np.uint8)
    m0 = mask(); clip = {"x": max(0, x0 - bw * .12), "y": max(0, y0 - bh * .55), "width": min(w, bw * 1.24), "height": bh * 2.1}
    for name, (dur, pts) in CUTS.items():
        if len(sys.argv) > 6 and name not in sys.argv[6:]: continue
        pg.evaluate("__lava.pointer(0,0,false);__comet.off();__lava.advance(4);__comet.advance(1)"); I, thin, small, n = [], [], [], round(dur * 60); seg = len(pts) - 1
        def snap():
            I.append(Image.open(io.BytesIO(pg.screenshot(clip=clip))).convert("RGB")); m = mask(); og = m[:cut_y]; thin.append(round(1 - float((cv2.morphologyEx(og, cv2.MORPH_OPEN, K) & og).sum() / max(1, og.sum())), 3)); small.append(int((m[cut_y:] != m0[cut_y:]).sum()))
        for i in range(n + 1):
            t = i / n * seg; k = min(int(t), seg - 1); f = t - k; X = x0 + bw * (pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f); Y = y0 + bh * (pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f)
            pg.evaluate(f"__comet.move({X},{Y});__comet.advance(1/60);__lava.pointer({X},{Y});__lava.advance(1/60)")
            if i in [round(n * q) for q in (.3, .55, .8, 1)]: snap()
        pg.evaluate("__lava.pointer(0,0,false);__comet.off()")
        for a in AFTER: pg.evaluate(f"__lava.advance({a});__comet.advance({a})"); snap()
        tw = 620; th = round(tw * I[0].height / I[0].width); sh = Image.new("RGB", (3 * tw, 4 * th)); [sh.paste(m.resize((tw, th), Image.LANCZOS), (i % 3 * tw, i // 3 * th)) for i, m in enumerate(I)]; sh.save(f"{OUT}/{name}.jpg", quality=92)
        for i in (3, 5): I[i].save(f"{OUT}/{name}-{i}.png")
        res[name] = {"duenn_max": max(thin), "duenn": thin, "sports_px_max": max(small)}
    b.close()
print(json.dumps(res))
