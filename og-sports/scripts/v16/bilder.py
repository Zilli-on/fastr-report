"""python bilder.py <url?capture> <ordner> [w h dpr] [schnitt ...] : rest picture plus ten strokes at their worst moment (D, C4, C11 of docs/V16_ABNAHME.md). One sheet: each stroke while the hand has just finished"""
import io, math, os, sys
from PIL import Image
from playwright.sync_api import sync_playwright
url, OUT = sys.argv[1:3]; w, h, d = (int(a) for a in (sys.argv[3:6] or (1440, 900, 1))); only = sys.argv[6:]; os.makedirs(OUT, exist_ok=True); touch = w < 1000
L = lambda *p: (lambda t: tuple(p[0][k] + (p[1][k] - p[0][k]) * t for k in (0, 1)))
def way(*pts): n = len(pts) - 1; return lambda t: L(pts[min(int(t * n), n - 1)], pts[min(int(t * n), n - 1) + 1])(t * n - min(int(t * n), n - 1))
CUTS = {"waagrecht": (.6, L((-.05, .12), (1.05, .12))), "mitte": (.6, L((-.05, .38), (1.05, .38))), "schraeg": (.6, L((-.05, -.30), (1.05, .70))), "senkrecht-o": (.35, L((.27, -.35), (.25, 1.05))), "senkrecht-g": (.35, L((.68, -.35), (.70, 1.05))),
        "schnell": (.12, L((.95, -.25), (.10, .85))), "zickzack": (1.3, way((-.02, .1), (.18, .7), (.34, 0), (.52, .7), (.68, 0), (.84, .7), (1.02, .1))), "kreis-o": (1.0, lambda t: (.24 + .15 * math.cos(6.28 * t), .36 + .27 * math.sin(6.28 * t))),
        "kreis-g": (1.0, lambda t: (.75 + .15 * math.cos(6.28 * t), .36 + .27 * math.sin(6.28 * t))), "halten": (1.2, L((.41, .36), (.411, .36)))}
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"])
    pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=d, is_mobile=touch, has_touch=touch); pg.on("pageerror", lambda e: print("E", str(e)[:1500])); pg.goto(url); pg.wait_for_function("window.__lava && window.__comet", timeout=40000); pg.wait_for_timeout(200)
    pg.evaluate("__lava.advance(2)"); x0, y0, bw, bh = pg.evaluate("__lava.box"); pg.screenshot(path=f"{OUT}/ruhe.png"); I = []
    clip = {"x": max(0, x0 - bw * .06), "y": max(0, y0 - bh * .35), "width": min(w, bw * 1.12), "height": bh * 1.55}
    for name, (dur, f) in CUTS.items():
        if only and name not in only: continue
        n = round(dur * 60); T = "true" if touch else "false"; js = "".join(f"__comet.move({x0 + bw * f(i / n)[0]:.1f},{y0 + bh * f(i / n)[1]:.1f},{T});__comet.advance(1/60);__lava.pointer({x0 + bw * f(i / n)[0]:.1f},{y0 + bh * f(i / n)[1]:.1f},true,{T});__lava.advance(1/60);" for i in range(n + 1))
        pg.evaluate("__lava.pointer(0,0,false);__comet.off();__lava.advance(3);__comet.advance(1)"); pg.evaluate(js); a = pg.screenshot(clip=clip); pg.evaluate("__lava.pointer(0,0,false);__comet.off();__lava.advance(.3);__comet.advance(.3)"); c = pg.screenshot(clip=clip); I.append([Image.open(io.BytesIO(q)).convert("RGB") for q in (a, c)]); I[-1][0].save(f"{OUT}/{name}.png")
    b.close()
tw = 900; th = round(tw * I[0][0].height / I[0][0].width); sh = Image.new("RGB", (2 * tw, len(I) * th)); [sh.paste(m.resize((tw, th), Image.LANCZOS), (k * tw, i * th)) for i, r in enumerate(I) for k, m in enumerate(r)]; sh.save(f"{OUT}/schnitte.jpg", quality=92)
