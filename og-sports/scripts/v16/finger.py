"""python finger.py <url> [format ...] : A1-A6 and C1-C10 of docs/V16_ABNAHME.md on the running page (no ?capture) with real browser input over CDP: touch for phones and tablets, mouse for desktops.
In every frame the page hands over the outline that is on the screen (?probe); all judging happens here, against the outline before the first touch."""
import base64, json, math, os, sys, tempfile, time
import cv2, numpy as np
from playwright.sync_api import sync_playwright
url = sys.argv[1]; F = {"375x667": (375, 667, 2, 1), "390x760": (390, 760, 2, 1), "390x844": (390, 844, 2, 1), "430x932": (430, 932, 2, 1), "820x1180": (820, 1180, 1, 1), "844x390": (844, 390, 2, 1), "1440x900": (1440, 900, 1, 0), "1920x1080": (1920, 1080, 1, 0)}
SAMPLER = """() => { const L = { get box() { return __lava.box; }, probe: (...a) => __lava.probe(...a) }, S = window.S = { on: false, f: [], t: [], scroll: 0, page: 0, menu: 0 };
  S.crop = () => { const k = document.getElementById('lava-canvas').width / innerWidth, b = L.box; return [Math.max(0, Math.floor((b[0] - b[2] * .04) * k)), Math.max(0, Math.floor((b[1] - b[3] * .1) * k)), Math.min(Math.round(innerWidth * k), Math.ceil(b[2] * 1.08 * k)), Math.ceil(b[3] * 1.2 * k), k]; };
  S.shot = (kind = 2) => { const c = S.crop(), n = Math.min(c[2], Math.round(innerWidth * c[4]) - c[0]), { b } = L.probe(kind, [c[0], c[1], n, c[3]]), o = new Uint8Array(n * c[3]); for (let y = 0; y < c[3]; y++) for (let x = 0, i = (c[3] - 1 - y) * n * 4 + 1; x < n; x++, i += 4) o[y * n + x] = b[i]; return { o, n, h: c[3], c }; };
  S.thin = s => { const q = S.k = innerWidth < 1000 && s.c[4] > 1 ? 2 : 1; if (q === 1) return s.o; const n = s.n >> 1, h = s.h >> 1, o = new Uint8Array(n * h); for (let y = 0; y < h; y++) for (let x = 0; x < n; x++) o[y * n + x] = s.o[(y * 2 * s.n + x * 2)]; return o; };      // every second pixel is enough for the frames on the way
  S.b64 = o => { let s = ''; for (let i = 0; i < o.length; i += 32768) s += String.fromCharCode.apply(0, o.subarray(i, i + 32768)); return btoa(s); };
  document.getElementById('lava-canvas').addEventListener('webglcontextlost', e => { S.lost = (S.lost || 0) + 1; S.why = e.statusMessage; S.t0 = performance.now(); });
  document.getElementById('lava-canvas').addEventListener('webglcontextrestored', () => { S.back = Math.round(performance.now() - S.t0); });
  const tick = () => { requestAnimationFrame(tick); const v = visualViewport; S.scroll = Math.max(S.scroll, Math.abs(scrollX), Math.abs(scrollY), Math.abs(document.body.scrollTop), Math.abs(document.documentElement.scrollTop)); if (v.scale === 1) S.page = Math.max(S.page, Math.abs(v.offsetTop), Math.abs(v.offsetLeft)); if (S.on && S.f.length < 420) { S.f.push(S.thin(S.shot())); S.t.push(performance.now()); } }; requestAnimationFrame(tick);
  addEventListener('contextmenu', e => { if (!e.defaultPrevented) S.menu++; });
  S.take = () => { S.on = false; const r = { f: S.f.map(S.b64), t: S.t, n: S.shot().n >> (S.k - 1) }; S.f = []; S.t = []; return r; }; }"""
def frames(r): return [np.frombuffer(base64.b64decode(f), np.uint8).reshape(-1, r["n"]) for f in r["f"]]
def run(p, name):
    w, h, d, touch = F[name]; out = {}
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"])
    cx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=d, is_mobile=bool(touch), has_touch=bool(touch)); pg = cx.new_page(); cd = cx.new_cdp_session(pg); err = []; pg.on("pageerror", lambda e: err.append(str(e)[:300])); pg.on("console", lambda m: m.type == "error" and err.append(m.text[:200]))
    pg.goto(url + ("&" if "?" in url else "?") + "probe"); pg.wait_for_function("window.__lava && window.__comet", timeout=60000)
    def send(kind, pts):
        if touch: cd.send("Input.dispatchTouchEvent", {"type": {"down": "touchStart", "move": "touchMove", "up": "touchEnd"}[kind], "touchPoints": [] if kind == "up" else [{"x": x, "y": y, "id": i} for i, (x, y) in enumerate(pts)]})
        elif kind != "up": cd.send("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": pts[0][0], "y": pts[0][1]})
        else: cd.send("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": 3, "y": h - 90})
    send("down", [(5, 60)]); send("up", 0); pg.wait_for_timeout(2500); pg.evaluate(SAMPLER)      # the first touch ends the unseen guiding hand
    def stroke(f, dur, fingers=1, up=True):
        t0 = time.time(); send("down", [f(0, k) for k in range(fingers)]); q = 0
        while q < 1: q = min(1, (time.time() - t0) / dur); send("move", [f(q, k) for k in range(fingers)])
        if up: send("up", 0)
    x0, y0, bw, bh = pg.evaluate("__lava.box"); U = bw / 1156; at = lambda x, y: (x0 + x * U, y0 + y * U); line = lambda a, z: (lambda q, k=0: (a[0] + (z[0] - a[0]) * q + 60 * k, a[1] + (z[1] - a[1]) * q))
    r0 = pg.evaluate("() => { const s = S.shot(); return { f: [S.b64(s.o)], n: s.n, c: s.c }; }"); ref = frames(r0)[0] > 127; cxx, cyy, _, _, k = r0["c"]
    def cut_at(m, letter):
        X = round((x0 + 577 * U) * k - cxx); Y = round((y0 + 237 * U) * k - cyy)
        return {"O": m[:Y, :X], "G": m[:Y, X:], "S": m[Y:], "OG": m[:Y], "all": m}[letter]
    cen = lambda m: np.array([v.mean() for v in np.nonzero(m)[::-1]]); iou = lambda a, c: float((a & c).sum() / max(1, (a | c).sum()))
    ed = lambda m: np.array([np.nonzero(m.any(0))[0][[0, -1]], np.nonzero(m.any(1))[0][[0, -1]]]).ravel()
    # A3, A4, A2
    e = ed(ref); mid = ((e[0] + e[1] + 1) / 2 + cxx) / k, ((e[2] + e[3] + 1) / 2 + cyy) / k; out["A3_mitte_px"] = [round(float(mid[0] - w / 2), 2), round(float(mid[1] - h / 2), 2)]
    PAGE = """() => { const d = document.documentElement, c = document.querySelector('.claim'), r = document.createRange(); r.selectNodeContents(c); const q = r.getBoundingClientRect(), n = document.querySelector('.footer').getBoundingClientRect(), b = __lava.box; return { seite: [d.scrollHeight - innerHeight, d.scrollWidth - innerWidth, document.body.scrollHeight - innerHeight, document.body.scrollWidth - innerWidth], zeile_x: +((q.left + q.right - innerWidth) / 2).toFixed(2), zeile_unter_logo: +(q.top - b[1] - b[3]).toFixed(1), zeile_ueber_fuss: +(n.top - q.bottom).toFixed(1), logo_mitte: [+(b[0] + b[2] / 2 - innerWidth / 2).toFixed(2), +(b[1] + b[3] / 2 - innerHeight / 2).toFixed(2)] }; }"""
    out["A2_A4"] = pg.evaluate(PAGE)
    # A1: twenty strokes
    P = [((.5, .45), (.5, .1)), ((.5, .2), (.5, .9)), ((.5, .9), (.5, .1)), ((.1, .5), (.9, .5)), ((.9, .5), (.1, .5)), ((.01, .5), (.9, .5)), ((.99, .5), (.1, .5)), ((.5, .01), (.5, .9)), ((.5, .99), (.5, .1)), ((.1, .1), (.9, .9)), ((.9, .1), (.1, .9)), ((.1, .9), (.9, .1)), ((.3, .4), (.7, .6)), ((.02, .3), (.6, .3)), ((.98, .7), (.3, .7)), ((.2, .5), (.2, .05)), ((.8, .5), (.8, .95)), ((.5, .5), (.99, .5)), ((.5, .5), (.01, .5)), ((.4, .55), (.4, .45))]
    for i, (a, z) in enumerate(P): stroke(line((a[0] * w, a[1] * h), (z[0] * w, z[1] * h)), (.08, .25, .6)[i % 3])
    if not touch:
        for dy in (400, -400): pg.mouse.move(w / 2, h / 2); pg.mouse.wheel(60, dy); pg.wait_for_timeout(120)
        for key in ("PageDown", "End", "Space", "ArrowDown", "Home"): pg.keyboard.press(key); pg.wait_for_timeout(60)
    pg.wait_for_timeout(300); out["A1_scroll_px"] = pg.evaluate("[S.scroll, S.page]"); pg.wait_for_timeout(1600)
    # C: strokes with the outline of every frame, from here on at every second pixel on phones
    full, kf, cf = ref, k, (cxx, cyy); q2 = 2 if touch and d > 1 else 1; ref = ref[:ref.shape[0] // q2 * q2:q2, :ref.shape[1] // q2 * q2:q2]; k /= q2; cxx /= q2; cyy /= q2
    worst = None
    circle = lambda q, k=0: at(290 + 210 * math.cos(q * 25) + 500 * k, 112 + 85 * math.sin(q * 25))
    tests = {"schnell": (line(at(-60, 40), at(1200, 190)), .12, 1), "langsam": (line(at(120, -60), at(160, 300)), 1.4, 1), "senkrecht_o": (line(at(300, -60), at(300, 290)), .35, 1), "senkrecht_g": (line(at(860, -60), at(860, 290)), .35, 1), "halten": (lambda q, k=0: at(300, 34), 5, 1), "kreisen": (circle, 3, 1), "rand": (line(at(700, 110), (w + 30 if not touch else w - 1, h * .52)), .3, 1)}
    if touch: tests["zwei_finger"] = (lambda q, k=0: at(250 + 600 * k + 60 * q, 34 + 150 * q), .8, 2)
    c1, c2, c4, c3 = {}, {}, 0, {}
    for n, (f, dur, fing) in tests.items():
        pg.evaluate("S.on = true"); stroke(f, dur, fing); end = pg.evaluate("performance.now()"); pg.wait_for_timeout(1900); r = pg.evaluate("S.take()"); M = [m > 127 for m in frames(r)]; leer = sum(not m.any() for m in M); M = [m for m in M if m.any()]
        if leer:
            out["leere_bilder"] = out.get("leere_bilder", 0) + leer; pg.wait_for_timeout(8000); print(name, n, "leere Bilder:", leer, "Kontext verloren:", pg.evaluate("[S.lost, S.why, 'zurueck nach ms', S.back, document.documentElement.className, S.shot().o.some(v => v > 127)]"), flush=True)
        if not M: continue
        if pg.evaluate("visualViewport.scale") != 1: c1[n] = "gezoomt"; continue
        c1[n] = round(max(float(np.linalg.norm(cen(m) - cen(ref))) for m in M) / k / bw * 100, 2)
        for o, other in (("senkrecht_o", "G"), ("halten", "G"), ("kreisen", "G"), ("senkrecht_g", "O")):
            if n == o: R = cut_at(ref, other); c2[n] = round(max(max(np.abs(ed(cut_at(m, other)) - ed(R)).max(), np.linalg.norm(cen(cut_at(m, other)) - cen(R))) for m in M) / k, 2)
        c2["SPORTS"] = max(c2.get("SPORTS", 0), round(max(float(np.abs(ed(cut_at(m, "S")) - ed(cut_at(ref, "S"))).max()) for m in M) / k, 2)); A = cut_at(ref, "OG").sum()
        for m in M:
            st = cv2.connectedComponentsWithStats(cut_at(m, "OG").astype(np.uint8), connectivity=8)[2][1:, 4]; z = int(((st < .015 * A) & (st > 6 * kf * kf / q2 / q2)).sum())
            if z > c4: c4 = z; worst = (n, m)
        back = [t - end for t, m in zip(r["t"][-len(M):], M) if t > end and iou(m, ref) < .99]; c3[n] = round((max(back) if back else 0) / 1000, 2)
    stroke(line(at(300, -40), at(300, 78)), .30, 1, False); c = pg.evaluate("() => { const s = S.shot(); return { f: [S.b64(s.o)], n: s.n }; }"); send("up", 0); y = round((y0 + 34 * U) * kf - cf[1]); X = round((x0 + 577 * U) * kf - cf[0]); holes = round(int((full[y, :X] & ~(frames(c)[0][y, :X] > 127)).sum()) / kf / U, 1); pg.wait_for_timeout(1500)      # C10: the hand has just come through the upper stroke
    out.update(C1_schwerpunkt_prozent=c1, C2_unberuehrt_px=c2, C3_zurueck_s=c3, C4_inseln=c4, C10_spalt_einheiten=holes)
    if worst: out["C4_wo"] = worst[0]; cv2.imwrite(os.path.join(tempfile.gettempdir(), f"og-insel-{name}.png"), worst[1].astype(np.uint8) * 255)
    t0 = time.time(); send("down", [(w / 2, h / 2)])
    while time.time() - t0 < 30: q = time.time() - t0; send("move", [(w * (.5 + .48 * math.sin(q * 7.3)), h * .5 + bh * .8 * math.sin(q * 11.9 + math.sin(q)))])
    send("up", 0); pg.wait_for_timeout(1500); r = pg.evaluate("() => { const s = S.shot(); return { f: [S.b64(s.o)], n: s.n }; }"); cv2.imwrite(os.path.join(tempfile.gettempdir(), f"og-wild-{name}.png"), np.vstack([frames(r)[0], full.astype(np.uint8) * 255])); out["kontext_verloren"] = pg.evaluate("S.lost || 0"); out["C3_nach_30s_wild_iou"] = round(iou(frames(r)[0] > 127, full), 4); out["A1_scroll_px_nach_30s"] = pg.evaluate("[S.scroll, S.page]")
    # C5: frames from the touch to the first visible change under the finger (picture, not outline); C6, C7: outline
    if touch:
        pg.evaluate("""() => { S.lat = []; let n = 0, from = -1, was = null; const px = () => { const [X, Y] = S.at, k = S.crop()[4], r = Math.round(9 * k), { b } = __lava.probe(0, [Math.round(X * k) - r, Math.round(Y * k) - r, 2 * r, 2 * r]), o = []; for (let i = 1; i < b.length; i += 12) o.push(b[i]); return o; };
          addEventListener('touchstart', () => { from = n; was = null; was = S.before; }, { passive: true }); const f = () => { requestAnimationFrame(f); n++; if (!S.at) return; const o = px(); if (from >= 0) { if (o.some((v, i) => Math.abs(v - was[i]) > 24)) { S.lat.push(n - from); from = -1; } } else S.before = o; }; requestAnimationFrame(f); }""")
        off7, jump = [], []
        for x, y in ((200, 34), (300, 34), (420, 34), (300, 190), (540, 112), (626, 112), (800, 34), (800, 190), (1000, 34)):
            X, Y = at(x, y); pg.evaluate("p => { S.at = p; }", [X, Y]); pg.wait_for_timeout(350); pg.evaluate("S.on = true"); send("down", [(X, Y)]); pg.wait_for_timeout(450); r = pg.evaluate("S.take()"); send("up", 0); M = [m > 127 for m in frames(r)]; yy, xx = np.mgrid[0:ref.shape[0], 0:ref.shape[1]]; far = np.hypot(xx + cxx - X * k, yy + cyy - Y * k) > 60 * U * k; hole = ref & ~M[-1] & (np.hypot(xx + cxx - X * k, yy + cyy - Y * k) < 32 * U * k)
            off7.append(round(float(np.linalg.norm(cen(hole) - np.array([X * k - cxx, Y * k - cyy]))) / k, 1) if hole.sum() > 4 else None); jump.append(min([iou(a & far, c & far) for a, c in zip(M, M[1:])] or [0])); pg.wait_for_timeout(1500)
        out["C5_bilder"] = pg.evaluate("S.lat"); out["C6_iou_ausserhalb"] = round(min(jump), 4); out["C7_px"] = off7; pg.evaluate("S.at = null")
        send("down", [at(300, 34)]); pg.wait_for_timeout(1500); out["C9"] = {"auswahl": pg.evaluate("String(getSelection())"), "menue": pg.evaluate("S.menu")}; send("up", 0)
        def pinch(a, z):      # A6: two fingers, the second one comes a moment later, as in a hand
            send("down", [(w / 2 - a, h / 2)]); send("down", [(w / 2 - a, h / 2), (w / 2 + a, h / 2)])
            for i in range(20): send("move", [(w / 2 - a - (z - a) * i / 19, h / 2), (w / 2 + a + (z - a) * i / 19, h / 2)]); pg.wait_for_timeout(16)
            send("up", 0); pg.wait_for_timeout(300); return round(pg.evaluate("visualViewport.scale"), 2)
        out["A6_zoom_auf_zu"] = [pinch(20, 90), pinch(150, 20)]
    r = []      # A5
    for W, H in ((w, h - 80), (h, w), (w, h)): pg.set_viewport_size({"width": W, "height": H}); pg.wait_for_timeout(500); q = pg.evaluate(PAGE); r.append(q["seite"] + q["logo_mitte"] + [q["zeile_ueber_fuss"]])
    out["A5_drehen"] = r; out["fehler"] = err; b.close(); return out
with sync_playwright() as p:
    for n in sys.argv[2:] or F: print(n, json.dumps(run(p, n), ensure_ascii=False), flush=True)
