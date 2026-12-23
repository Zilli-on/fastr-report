"""python masse.py <url> [w h dpr] : A1-A3, A5-A9 of docs/V12_ABNAHME.md from the silhouette (capture hook, simulated time)"""

import base64
import io
import json
import sys

import cv2
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

url = sys.argv[1]
w, h, dpr = (int(a) for a in (sys.argv[2:5] or (1440, 900, 1)))
ARGS = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"]
out = {}
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=ARGS)
    pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=dpr)
    pg.on("pageerror", lambda e: print("E", str(e)[:400]))
    pg.goto(url)
    pg.wait_for_function("window.__lava", timeout=20000)
    pg.wait_for_timeout(800)

    def mask():
        r = pg.evaluate("window.__lava.mask()")
        out["_css"] = r["css"]
        return np.frombuffer(r["m"].encode(), np.uint8).reshape(r["h"], r["w"]) == 49

    adv = lambda s: pg.evaluate(f"window.__lava.advance({s})")

    # the official mark, rendered by the browser into the same box
    box = pg.evaluate("window.__lava.box")
    png = pg.evaluate(
        """async b => { const i = new Image(); i.src = 'assets/og-mark-white.svg'; await i.decode();
      const c = document.createElement('canvas'); c.width = innerWidth; c.height = innerHeight; c.getContext('2d').drawImage(i, ...b); return c.toDataURL(); }""",
        box,
    )
    svg = (
        np.array(Image.open(io.BytesIO(base64.b64decode(png.split(",")[1]))))[..., 3]
        > 127
    )
    m0 = mask()
    css = out.pop("_css")
    H, W = m0.shape
    up = lambda m: (
        cv2.resize(
            m.astype(np.uint8),
            (svg.shape[1], svg.shape[0]),
            interpolation=cv2.INTER_NEAREST,
        )
        > 0
    )
    x0, y0, bw, bh = (round(v) for v in box)
    pad = 24
    win = np.s_[max(0, y0 - pad) : y0 + bh + pad, max(0, x0 - pad) : x0 + bw + pad]
    iou = lambda a, c: float((a & c).sum() / max(1, (a | c).sum()))
    out["A9_iou_mark"] = round(iou(up(m0)[win], svg[win]), 3)

    adv(14)
    counts, prev, a2, a8 = [], None, [], []
    ref = None
    a3 = []
    small = lambda m: m.copy()
    mark_small = (
        cv2.resize(svg.astype(np.uint8), (W, H), interpolation=cv2.INTER_AREA) > 0
    )
    hist = []
    for t in range(91):
        m = mask()
        n, _, st, _ = cv2.connectedComponentsWithStats(
            m.astype(np.uint8), connectivity=8
        )
        if t <= 30:
            counts.append(
                int((st[1:, 4] * css * css > 600).sum())
            )  # pieces over 600 css px²: a drop you can see
        if len(hist) >= 2:
            a2.append((m ^ hist[-2]).sum() / m.sum())
        if t >= 10:
            a3.append((m ^ hist[0]).sum() / hist[0].sum())
        if t <= 60:
            a8.append(iou(m, mark_small))
        hist.append(m)
        adv(1)
    out["A1_pieces_median"] = float(np.median(counts))
    out["A1_changes"] = int(sum(a != c for a, c in zip(counts, counts[1:])))
    out["A1_series"] = counts
    out["A2_mean_change_2s"] = round(float(np.mean(a2)), 3)
    out["A3_min_diff_10_90s"] = round(float(min(a3)), 3)
    out["A8_max_iou"] = round(max(a8), 3)

    # A5/A6: drive through the fullest place, five times. The lamp's own drift is held, so the gap itself is timed
    yy, xx = np.mgrid[0:H, 0:W]
    disc = lambda cx, cy, r: (xx - cx) ** 2 + (yy - cy) ** 2 < r * r
    drops, fills = [], []
    for k in range(5):
        pg.evaluate("window.__lava.hold(true)")
        adv(2)
        m = mask()
        m[: int(H * 0.15)] = m[int(H * 0.85) :] = False
        m[:, : int(W * 0.15)] = m[:, int(W * 0.85) :] = False
        dt = cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 5)
        cy, cx = np.unravel_index(np.argmax(dt), dt.shape)
        X, Y, r = cx * css, cy * css, 60 / css
        spot = disc(cx, cy, r)
        before, low = m[spot].mean(), 1.0
        for i in range(36):   # 720 px in 0.6 s, straight through
            pg.evaluate(f"window.__lava.pointer({X - 360 + 20 * i},{Y}); window.__lava.advance(1/60)")
            if 16 <= i <= 30:
                low = min(low, mask()[spot].mean())
        pg.evaluate("window.__lava.pointer(0,0,false)")
        drops.append(1 - low / before)
        t, series = 0.3, []
        while t < 6:
            series.append(mask()[spot].mean())
            low = min(low, series[-1])
            if series[-1] >= low + 0.8 * (before - low) and t > 0.4:
                break
            adv(0.1)
            t += 0.1
        fills.append(round(t, 1))
        pg.evaluate("window.__lava.hold(false)")
        adv(4)
    out["A5_drop"] = [round(float(d), 2) for d in drops]
    out["A6_refill_s"] = fills

    # A7: tap against a resting pointer at the same place
    m = mask()
    dt = cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 5)
    cy, cx = np.unravel_index(np.argmax(dt), dt.shape)
    pg.evaluate(f"window.__lava.tap({cx * css},{cy * css})")
    adv(0.35)
    out["A7_tap_change_0.35s"] = round(float((mask() ^ m).sum() / m.sum()), 3)
    b.close()
print(json.dumps(out))
