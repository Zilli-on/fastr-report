"""python live.py <url> <ordner> <format ...> : the running page (?probe) with real browser input over CDP. Film strips of the screen itself (screencast), two fingers included; rest shape after every stroke and after 30 s of wild
strokes against <ordner>/../ruhe-<format>.npy if it is there, else against the first picture; scrolling; first picture after the touch; going in again during the way home"""
import base64, io, json, math, os, sys, time
import cv2, numpy as np
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
url, OUT = sys.argv[1:3]; F = {"390x844": (390, 844, 2, 1), "375x667": (375, 667, 2, 1), "820x1180": (820, 1180, 1, 1), "844x390": (844, 390, 2, 1), "1440x900": (1440, 900, 1, 0), "1920x1080": (1920, 1080, 1, 0)}
WATCH = """() => { const S = window.S = { max: 0 }; const f = () => { requestAnimationFrame(f); const v = visualViewport; S.max = Math.max(S.max, Math.abs(scrollX), Math.abs(scrollY), document.body.scrollTop, document.documentElement.scrollTop, v.scale === 1 ? Math.abs(v.offsetTop) + Math.abs(v.offsetLeft) : 0);
    if (S.on) { const c = document.getElementById('lava-canvas'), { w, h, b } = __lava.probe(2, [0, 0, c.width, c.height]); let n = 0, e = 0; for (let i = 0, k = 0; k < w * h; i += 4, k++) if (b[i] > 127) { n++; const x = k % w, y = k / w | 0; if (!x || !y || x === w - 1 || y === h - 1) e++; } S.a.push([performance.now(), n, e]); } }; requestAnimationFrame(f); }"""
def run(p, name):
    w, h, d, touch = F[name]; os.makedirs(f"{OUT}/{name}", exist_ok=True); out = {}
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"]); cx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=d, is_mobile=bool(touch), has_touch=bool(touch)); pg = cx.new_page(); cd = cx.new_cdp_session(pg); err = []; pg.on("pageerror", lambda e: err.append(str(e)[:300]))
    pg.goto(url + "?probe"); pg.wait_for_function("window.__lava && window.__comet", timeout=60000)
    def send(kind, pts):
        if touch: cd.send("Input.dispatchTouchEvent", {"type": {"down": "touchStart", "move": "touchMove", "up": "touchEnd"}[kind], "touchPoints": [] if kind == "up" else [{"x": x, "y": y, "id": i} for i, (x, y) in enumerate(pts)]})
        else: cd.send("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": pts[0][0] if pts else 3, "y": pts[0][1] if pts else h - 90})
    send("down", [(5, 60)]); send("up", 0); pg.wait_for_timeout(2000); pg.evaluate(WATCH); x0, y0, bw, bh = pg.evaluate("__lava.box"); at = lambda u, v: (x0 + bw * u, y0 + bh * v)
    def shape(): r = pg.evaluate("() => { const c = document.getElementById('lava-canvas'), { w, h, b } = __lava.probe(2, [0, 0, c.width, c.height]); let s = ''; const o = new Uint8Array(w * h); for (let i = 0; i < o.length; i++) o[i] = b[i * 4]; for (let i = 0; i < o.length; i += 32768) s += String.fromCharCode.apply(0, o.subarray(i, i + 32768)); return { w, h, s: btoa(s) }; }"); return np.frombuffer(base64.b64decode(r["s"]), np.uint8).reshape(r["h"], r["w"])[::-1] > 127
    old = f"{OUT}/../ruhe-{name}.npy"; R = np.load(old) if os.path.exists(old) else shape(); iou = lambda m: round(float((m & R).sum() / (m | R).sum()), 4); out["ruhe_vorher"] = iou(shape())
    line = lambda a, z: lambda t, k=0: at(a[0] + (z[0] - a[0]) * t + .30 * k, a[1] + (z[1] - a[1]) * t)
    T = {"langsam": (1.6, line((-.02, .15), (1.02, .55)), 1), "schnell": (.18, line((.02, .75), (.95, -.05)), 1), "kreisen": (2.4, lambda t, k=0: at(.25 + .17 * math.cos(17 * t), .36 + .30 * math.sin(17 * t)), 1), "halten": (2, line((.46, .36), (.462, .36)), 1)}
    if touch: T["zwei-finger"] = (.9, line((.12, .1), (.40, .7)), 2)
    def stroke(dur, f, n=1):
        t0 = time.time(); send("down", [f(0, k) for k in range(n)]); q = 0
        while q < 1: q = min(1, (time.time() - t0) / dur); send("move", [f(q, k) for k in range(n)])
        send("up", 0)
    if touch:      # first picture after the touch
        pg.evaluate("""() => { S.lat = []; let n = 0, from = -1, was = null; const px = () => { const k = document.getElementById('lava-canvas').width / innerWidth, r = Math.round(14 * k), { b } = __lava.probe(0, [Math.round(S.at[0] * k) - r, Math.round(S.at[1] * k) - r, 2 * r, 2 * r]), o = []; for (let i = 1; i < b.length; i += 12) o.push(b[i]); return o; };
          addEventListener('touchstart', () => { from = n; was = S.before; }, { passive: true }); const f = () => { requestAnimationFrame(f); n++; if (!S.at) return; const o = px(); if (from >= 0) { if (o.some((v, i) => Math.abs(v - was[i]) > 24)) { S.lat.push(n - from); from = -1; } } else S.before = o; }; requestAnimationFrame(f); }""")
        for u, v in ((.03, .4), (.25, .1), (.46, .36), (.7, .1), (.95, .5)): X = at(u, v); pg.evaluate("p => { S.at = p; }", list(X)); pg.wait_for_timeout(300); send("down", [X]); pg.wait_for_timeout(200); send("up", 0); pg.wait_for_function("__lava.washed", timeout=20000)
        out["erstes_bild"] = pg.evaluate("S.lat"); pg.evaluate("S.at = null")
    for t, (dur, f, n) in T.items():
        pics = []
        def frame(e): pics.append((e["metadata"]["timestamp"], e["data"])); cd.send("Page.screencastFrameAck", {"sessionId": e["sessionId"]})
        cd.on("Page.screencastFrame", frame); cd.send("Page.startScreencast", {"format": "jpeg", "quality": 80, "maxWidth": w * d, "maxHeight": h * d}); pg.wait_for_timeout(150); stroke(dur, f, n); end = time.time(); rest = None
        while time.time() - end < 14:
            pg.wait_for_timeout(100)
            if pg.evaluate("__lava.washed"): rest = round(time.time() - end, 2); break
        cd.send("Page.stopScreencast"); cd.remove_listener("Page.screencastFrame", frame); m = shape(); out[t] = {"ruhe_s": rest, "iou": iou(m), "reste": int((cv2.dilate(R.astype(np.uint8), np.ones((9, 9), np.uint8)) == 0)[m].sum()), "zoom": pg.evaluate("visualViewport.scale")}
        keep, last = [], 0
        for ts, data in pics:
            if ts - last >= .075: keep.append((ts, data)); last = ts
        if len(keep) > 2: out[t]["bilder_pro_s"] = round((len(keep) - 1) / (keep[-1][0] - keep[0][0]), 1)
        cols = 8 if touch else 5; tw = 250 if touch else 400; I = []
        for ts, data in keep: im = Image.open(io.BytesIO(base64.b64decode(data))).convert("RGB"); s = im.width / w; I.append((ts - end, im.crop((0, int(max(0, y0 - bw * .6) * s), im.width, int(min(h, y0 + bh + bw * .6) * s))) if touch else im))
        if I:
            th = round(tw * I[0][1].height / I[0][1].width); sh = Image.new("RGB", (cols * tw, math.ceil(len(I) / cols) * th)); dr = ImageDraw.Draw(sh)
            for k, (ts, im) in enumerate(I): sh.paste(im.resize((tw, th), Image.LANCZOS), (k % cols * tw, k // cols * th)); dr.text((k % cols * tw + 5, k // cols * th + 3), f"{ts:+.2f}s", fill=(160, 160, 160))
            sh.save(f"{OUT}/{name}/{t}.jpg", quality=86)
        pg.wait_for_timeout(200)
    # A4, A7, B2 in every picture on the screen, a second time in; A6
    pg.evaluate("() => { S.a = []; S.on = true; }"); stroke(1.2, line((0, .2), (1, .5))); pg.wait_for_timeout(1800); stroke(.5, line((.1, .7), (.5, .1))); pg.wait_for_timeout(9500); A = np.array(pg.evaluate("() => { S.on = false; return S.a; }"), float); n = R.sum(); out["flaeche"] = [round(float(A[:, 1].min() / n), 3), round(float(A[:, 1].max() / n), 3)]; out["rand_px"] = int(A[:, 2].max()); out["groesster_sprung_letzte_3_s"] = round(float(np.abs(np.diff(A[A[:, 0] > A[-1, 0] - 6000][:, 1])).max() / n), 4); out["groesster_sprung"] = round(float(np.abs(np.diff(A[:, 1])).max() / n), 4)
    t0 = time.time(); send("down", [(w / 2, h / 2)])
    while time.time() - t0 < 30: q = time.time() - t0; send("move", [(w * (.5 + .48 * math.sin(q * 7.3)), h * .5 + bh * .8 * math.sin(q * 11.9 + math.sin(q)))])
    send("up", 0); t0 = time.time(); pg.wait_for_function("__lava.washed", timeout=30000); m = shape(); out["nach_30_s_wild"] = {"ruhe_s": round(time.time() - t0, 2), "iou": iou(m), "reste": int((cv2.dilate(R.astype(np.uint8), np.ones((9, 9), np.uint8)) == 0)[m].sum())}; out["scroll_px"] = pg.evaluate("S.max"); out["fps"] = pg.evaluate("[__lava.fps, __lava.quality]"); out["fehler"] = err
    if not os.path.exists(old) and "--ruhe" in sys.argv: np.save(old, R)
    b.close(); return out
with sync_playwright() as p:
    for n in [a for a in sys.argv[3:] if a in F]: print(n, json.dumps(run(p, n), ensure_ascii=False), flush=True)
