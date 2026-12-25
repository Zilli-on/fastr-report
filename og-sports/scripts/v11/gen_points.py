"""OG SPORTS v11 - liquid logo: point cloud + flow guide, computed once (numpy/scipy), read by Blender per frame.

Body model: every 2D sample p inside the logo gets a sphere of radius rho = min(RMAX, d(p)), d = distance to the logo
edge. The union of these spheres is exactly the logo silhouette, with a round "pillow" profile of radius RMAX at the
edges (thin strokes become round tubes). The flow: one guide curve = 3D spiral -> loop around the O -> bridge -> loop
around the G -> down and along SPORTS. Every point travels along the guide behind the head, peels off at its own guide
position and spreads to its final place.
"""

import re
import sys
import json
import numpy as np
from matplotlib.path import Path
from scipy.ndimage import distance_transform_edt, gaussian_filter1d

SVG = sys.argv[1]
OUT = sys.argv[2]
U = 0.01  # 1 SVG unit = 1 cm
RMAX = 0.33  # pillow radius (m) -> body depth 0.66 = 66 units (OG height 216)
RMIN = 0.022
FINE = 0.012  # raster step (m)

src = open(SVG, encoding="utf-8").read()
paths = re.findall(
    r'<path id="([^"]+)" d="([^"]+)"[^>]*?(?:transform="translate\(([-\d.]+) ([-\d.]+)\)")?/>',
    src,
)


def flatten(d, tx, ty):
    toks = re.findall(r"[MHVCLZ]|-?\d+\.?\d*", d)
    subs, cur, x, y, i, cmd = [], [], 0.0, 0.0, 0, None
    while i < len(toks):
        t = toks[i]
        if t in "MHVCLZ":
            cmd = t
            i += 1
            if cmd == "Z":
                if cur:
                    subs.append(cur)
                    cur = []
                continue
        if cmd == "M":
            if cur:
                subs.append(cur)
            x, y = float(toks[i]), float(toks[i + 1])
            i += 2
            cur = [(x, y)]
            cmd = "L"
        elif cmd == "L":
            x, y = float(toks[i]), float(toks[i + 1])
            i += 2
            cur.append((x, y))
        elif cmd == "H":
            x = float(toks[i])
            i += 1
            cur.append((x, y))
        elif cmd == "V":
            y = float(toks[i])
            i += 1
            cur.append((x, y))
        elif cmd == "C":
            c = [float(v) for v in toks[i : i + 6]]
            i += 6
            p0 = np.array([x, y])
            p1 = np.array(c[0:2])
            p2 = np.array(c[2:4])
            p3 = np.array(c[4:6])
            for s in np.linspace(0, 1, 13)[1:]:
                q = (
                    (1 - s) ** 3 * p0
                    + 3 * (1 - s) ** 2 * s * p1
                    + 3 * (1 - s) * s * s * p2
                    + s**3 * p3
                )
                cur.append(tuple(q))
            x, y = c[4], c[5]
    if cur:
        subs.append(cur)
    return [[(px + tx, py + ty) for px, py in s] for s in subs]


# raster: logo in metres, x right, y up, centred at the origin
W, H = 1156, 313
nx, ny = int(W * U / FINE) + 40, int(H * U / FINE) + 40
xs = (np.arange(nx) - 20) * FINE - W * U / 2
ys = (np.arange(ny) - 20) * FINE - H * U / 2
GX, GY = np.meshgrid(xs, ys)
pts2 = np.c_[GX.ravel(), GY.ravel()]
label = np.zeros(GX.shape, np.int8)  # 1 = O, 2 = G, 3 = SPORTS
for pid, d, tx, ty in paths:
    tx = float(tx or 0)
    ty = float(ty or 0)
    inside = np.zeros(len(pts2), bool)
    for sub in flatten(d, tx, ty):
        poly = np.array(sub) * U
        poly[:, 0] -= W * U / 2
        poly[:, 1] = H * U / 2 - poly[:, 1]
        inside ^= Path(poly).contains_points(pts2)  # even-odd fill
    g = 1 if pid == "OG-O" else 2 if pid == "OG-G" else 3
    label[inside.reshape(GX.shape)] = g
mask = label > 0
dist = distance_transform_edt(mask) * FINE

# samples: fine near edges (radius < RMAX), coarse inside
# samples on iso-contours of the edge distance (edge-parallel rows -> a smooth pillow, no lattice ribs)
from scipy.ndimage import gaussian_filter, maximum_filter
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
ds = gaussian_filter(dist, 1.2)
SPC = 0.016
pts, rads = [], []
levels = list(np.arange(0.03, RMAX, 0.024)) + [RMAX]
cs = plt.contour(GX, GY, ds, levels=levels)
for lev, segs_ in zip(cs.levels, cs.allsegs):
    for seg in segs_:
        if len(seg) < 3: continue
        dl = np.r_[0, np.cumsum(np.linalg.norm(np.diff(seg, axis=0), axis=1))]
        if dl[-1] < SPC: continue
        tt = np.arange(0, dl[-1], SPC)
        pts.append(np.c_[np.interp(tt, dl, seg[:, 0]), np.interp(tt, dl, seg[:, 1])]); rads.append(np.full(len(tt), lev))
# ridge of thin strokes (max distance below RMAX): radius = local distance
ridge = mask & (ds >= RMIN) & (ds < RMAX) & (ds >= maximum_filter(ds, 3) - 1e-9)
iy, ix = np.nonzero(ridge)
pts.append(np.c_[GX[iy, ix], GY[iy, ix]]); rads.append(ds[iy, ix])
# interior fill, coarse
inn = mask & (ds > RMAX + 0.02)
cm = np.zeros_like(inn); cm[::6, ::6] = True
iy, ix = np.nonzero(inn & cm)
pts.append(np.c_[GX[iy, ix], GY[iy, ix]]); rads.append(np.full(len(iy), RMAX))
P = np.vstack(pts); R = np.concatenate(rads)
# label from the nearest raster cell
jx = np.clip(np.round((P[:, 0] - xs[0]) / FINE).astype(int), 0, nx - 1)
jy = np.clip(np.round((P[:, 1] - ys[0]) / FINE).astype(int), 0, ny - 1)
L = label[jy, jx]
okL = L > 0
P, R, L = P[okL], R[okL], L[okL]
print(
    "points", len(P), "O", (L == 1).sum(), "G", (L == 2).sum(), "SPORTS", (L == 3).sum()
)


# ---- guide: centre lines of O and G by angle bins
def loop_centre(sel, start_deg, direction):
    q = P[sel]
    c = q.mean(0)
    ang = np.degrees(np.arctan2(q[:, 1] - c[1], (q[:, 0] - c[0]) * 0.55)) % 360
    rel = ((ang - start_deg) * direction) % 360  # 0..360 along the flow
    nb = 180
    b = np.minimum((rel / 360 * nb).astype(int), nb - 1)
    cen = np.array(
        [q[b == k].mean(0) if (b == k).any() else [np.nan, np.nan] for k in range(nb)]
    )
    for k in range(nb):  # fill empty bins
        if np.isnan(cen[k, 0]):
            cen[k] = cen[k - 1]
    # smooth circularly
    ext = np.r_[cen[-8:], cen, cen[:8]]
    ext = gaussian_filter1d(ext, 2.5, axis=0)[8:-8]
    return ext, rel / 360.0


o_sel = L == 1
g_sel = L == 2
s_sel = L == 3
o_line, o_rel = loop_centre(
    o_sel, 345, 1
)  # enters at the lower right, runs ccw (up, over the top, left, bottom)
g_line, g_rel = loop_centre(g_sel, 180, -1)

# spiral: from far back and up-right, coiling 2.2 turns towards the camera into the O entry
entry = o_line[0]
turns, n_sp = 2.2, 300
k = np.linspace(0, 1, n_sp)
ang = -2 * np.pi * turns * (1 - k)                     # ends at angle 0 moving ccw (upwards), like the O flow
rad = 1.15 + 3.2 * (1 - k) ** 1.2
spc = np.array([entry[0] - 1.15, entry[1]])
sx = spc[0] + rad * np.cos(ang)
sy = spc[1] + rad * np.sin(ang) * 0.62 + 1.4 * (1 - k) ** 2
sz = -9.0 * (1 - k) ** 1.6                              # depth (away from camera = negative)
spiral = np.c_[sx, sy, sz]


def lift(a):
    return np.c_[a, np.zeros(len(a))]


bridge1 = np.linspace(lift(o_line[-1:])[0], lift(g_line[:1])[0], 25)[1:-1]
segs = [spiral, lift(o_line), bridge1, lift(g_line)]
guide = np.vstack(segs)
# smooth the joins only (keep loops close to the shape)
sm = gaussian_filter1d(guide, 3.0, axis=0)
guide = sm
seglen = np.r_[0, np.cumsum(np.linalg.norm(np.diff(guide, axis=0), axis=1))]
starts = np.cumsum([0] + [len(s) for s in segs])


def seg_u(i, rel):
    a, b = starts[i], starts[i + 1] - 1
    idx = a + rel * (b - a)
    return np.interp(idx, np.arange(len(guide)), seglen)


u = np.zeros(len(P))
u[o_sel] = seg_u(1, o_rel)
u[g_sel] = seg_u(3, g_rel)
u[s_sel] = np.nan
marks = {
    "spiral_end": float(seglen[starts[1]]),
    "o_end": float(seglen[starts[2] - 1]),
    "g_start": float(seglen[starts[3]]),
    "g_end": float(seglen[starts[4] - 1]),
    "end": float(seglen[-1]),
}
print(json.dumps(marks))
np.savez(OUT, P=P, R=R, L=L, u=u, guide=guide, glen=seglen, marks=json.dumps(marks))
