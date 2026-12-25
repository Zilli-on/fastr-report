"""python film.py <url?capture> <ordner> <w> <h> <dpr> [folge ...] : film strips of docs/V17_ABNAHME.md, 60 steps a second, 12 pictures a second (Z = steps per picture), from the first touch to rest.
Per picture: visible area, IoU with the rest shape, free drops, contact with the picture's edge. Writes <folge>.json, single pictures and strips"""
import io, json, math, os, sys
import cv2, numpy as np
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
url, OUT = sys.argv[1:3]; w, h, d = (int(a) for a in sys.argv[3:6]); only = sys.argv[6:]; touch = w < 1000; T = "true" if touch else "false"; Z = int(os.environ.get("Z", 5)); os.makedirs(OUT, exist_ok=True)
line = lambda a, z: lambda t: (a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t)
S = {"langsam": (1.6, line((-.04, .15), (1.04, .55))), "schnell": (.18, line((.02, .75), (.95, -.05))), "kreisen": (2.4, lambda t: (.25 + .17 * math.cos(17 * t), .36 + .30 * math.sin(17 * t))),
     "halten": (2.0, line((.46, .36), (.462, .36))), "herunter": (.5, line((.70, .05), (.60, 1.5 if touch else 1.25)))}
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"])
    pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=d, is_mobile=touch, has_touch=touch); pg.on("pageerror", lambda e: print("E", str(e)[:1500])); pg.on("console", lambda m: m.type in ("error", "warning") and print("C", m.text[:800]))
    pg.goto(url); pg.wait_for_function("window.__lava && window.__comet", timeout=60000); pg.wait_for_timeout(200); pg.evaluate("__lava.advance(1)"); x0, y0, bw, bh = pg.evaluate("__lava.box")
    def mask(): r = pg.evaluate("__lava.mask(2)"); return np.frombuffer(r["m"].encode(), np.uint8).reshape(r["h"], r["w"]) == 49
    R = mask(); A = R.sum(); pg.screenshot(path=f"{OUT}/ruhe.png"); np.save(f"{OUT}/ruhe.npy", R); print("bench ms/step ruhe", pg.evaluate("__lava.bench(60)"))
    for name, (dur, f) in S.items():
        if only and name not in only: continue
        F, D = [], []; n = round(dur * 60)
        for i in range(0, n + 600, Z):
            js = "".join((f"__comet.move({x0 + bw * f(k / n)[0]:.1f},{y0 + bh * f(k / n)[1]:.1f},{T});__lava.pointer({x0 + bw * f(k / n)[0]:.1f},{y0 + bh * f(k / n)[1]:.1f},true,{T});" if k <= n else "__comet.off();__lava.pointer(0,0,false);") + "__comet.advance(1/60);__lava.advance(1/60);" for k in range(i, i + Z))
            pg.evaluate(js); im = Image.open(io.BytesIO(pg.screenshot())).convert("RGB"); m = mask(); st = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8)[2][1:, 4]; e = np.r_[m[0], m[-1], m[:, 0], m[:, -1]].any()
            F.append(im); D.append({"t": round((i + Z) / 60 - dur, 2), "flaeche": round(float(m.sum() / A), 3), "iou": round(float((m & R).sum() / (m | R).sum()), 4), "teile": int((st > 12 * d * d).sum()), "rand": bool(e)})
            if D[-1]["t"] > 0 and pg.evaluate("__lava.washed"): break
        back = [q["t"] for q in D if q["t"] > 0 and q["iou"] < .99]; last = [abs(a["flaeche"] - c["flaeche"]) for a, c in zip(D[-13:], D[-12:])]
        print(name, json.dumps({"bis_iou_099_s": back[-1] if back else 0, "ruhe_s": D[-1]["t"], "flaeche": [min(q["flaeche"] for q in D), max(q["flaeche"] for q in D)], "iou_min": min(q["iou"] for q in D), "iou_ende": D[-1]["iou"], "teile_max": max(q["teile"] for q in D), "sprung_ende": round(max(last or [0]), 4), "rand": any(q["rand"] for q in D)}), flush=True)
        os.makedirs(f"{OUT}/{name}", exist_ok=True); [im.save(f"{OUT}/{name}/{k:03d}.jpg", quality=88) for k, im in enumerate(F)]
        json.dump(D, open(f"{OUT}/{name}.json", "w")); top, bot = (int(y0 - bw * .75), int(y0 + bh + bw * .75)) if touch else (0, h); cols = 8 if touch else 5; tw = 300 if touch else 460; crop = [im.crop((0, max(0, top) * d, w * d, min(h, bot) * d)) for im in F]; th = round(tw * crop[0].height / crop[0].width)
        per = cols * (4 if touch else 6)
        for s in range(0, len(F), per):
            q = crop[s:s + per]; sh = Image.new("RGB", (cols * tw, math.ceil(len(q) / cols) * th)); dr = ImageDraw.Draw(sh)
            for k, im in enumerate(q): sh.paste(im.resize((tw, th), Image.LANCZOS), (k % cols * tw, k // cols * th)); dr.text((k % cols * tw + 6, k // cols * th + 4), f"{D[s + k]['t']:+.2f}s", fill=(150, 150, 150))
            sh.save(f"{OUT}/{name}-{s // per + 1}.jpg", quality=88)
    b.close()
