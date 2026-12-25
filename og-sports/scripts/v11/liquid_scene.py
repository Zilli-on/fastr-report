# OG SPORTS v11 - liquid logo intro. Run: blender -b -P liquid_scene.py -- <mode> [args]
#   still <t_seconds...>            : quick stills (EEVEE-free Cycles) to frames/still_<t>.png
#   seq <first> <last> <outdir>     : render intro/loop frames (frame index = 24 fps time base, intro 0..132, loop 133..228)
# Positions are computed per frame in numpy (flow.npz from gen_points.py) and written into a vertex cloud; a Geometry
# Nodes modifier turns the spheres into ONE fused surface (Points to Volume -> Volume to Mesh).
import bpy
import sys
import os
import math
import json
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else ["still", "5.5"]
CFG = (
    json.load(open(os.path.join(HERE, "cfg.json")))
    if os.path.exists(os.path.join(HERE, "cfg.json"))
    else {}
)
FPS = 24
TI = 5.5  # intro length (s); loop = 4 s after it, seamless
TL = 4.0
VOX = CFG.get("vox", 0.014)
KF = CFG.get("fillet", 0.0)

d = np.load(os.path.join(HERE, "flow.npz"))
P, R, L, U = d["P"], d["R"], d["L"], d["u"]
guide, glen = d["guide"], d["glen"]
marks = json.loads(str(d["marks"]))
N = len(P)
rng = np.random.default_rng(7)
DELTA = 7.0
RS = CFG.get("rs", 0.44)
M = 640                        # stream radius: every point in the snake is part of one thick tube  # snake length along the guide (m)
_uc = np.clip(np.nan_to_num(U), 0, glen[-1])
_gu = np.c_[[np.interp(_uc, glen, guide[:, k]) for k in range(2)]].T
_offn = np.linalg.norm(P - _gu, axis=1)
_offn = _offn / np.percentile(_offn[L < 3], 98)
delta = np.clip(_offn, 0, 1) * CFG.get("fill", 1.6) + rng.random(N) * CFG.get("djit", 0.03)   # centre first, edges last: one coherent front
jit = rng.normal(size=(N, 3))
jit /= np.linalg.norm(jit, axis=1, keepdims=True)
jit *= (rng.random(N) ** 0.5)[:, None]
phase = rng.random(N) * 6.283
og = L < 3
sp = L == 3
GEND = marks["g_end"]
T_LAY = 4.25  # head reaches the end of the G


def H(t):  # head position along the guide: pours in, slows while it fills
    x = np.clip(t / T_LAY, 0, 1)
    e = 0.35 * x + 0.65 * (1 - (1 - x) ** 2.2)
    return -2.0 + (GEND + DELTA + 2.0) * e


tg = np.linspace(0, T_LAY, 2000)
Hg = H(tg)
t_settle = np.where(og, np.interp(np.nan_to_num(U) + delta, Hg, tg), 0.0)
# SPORTS drips out of the OG mass, left to right, after the O and while the G closes
xs = P[:, 0]
x0, x1 = xs[sp].min(), xs[sp].max()
ts_sp = 3.55 + 1.05 * (xs - x0) / (x1 - x0)
DRIP = 0.75
drip_from = np.c_[np.clip(xs, -5.4, 5.2), np.full(N, -0.42), np.zeros(N)]


def guide_at(p):
    """position + tangent on the guide at arc length p (p<0: straight on, further back in depth)"""
    pc = np.clip(p, 0, glen[-1])
    pos = np.c_[[np.interp(pc, glen, guide[:, k]) for k in range(3)]].T
    back = np.minimum(p, 0)[:, None]
    t0 = guide[1] - guide[0]
    t0 /= np.linalg.norm(t0)
    return pos + back * (-t0) * -1.0


def smooth(a, b, x):
    y = np.clip((x - a) / (b - a), 0, 1)
    return y * y * (3 - 2 * y)


def wave(
    t_loop,
):  # the standing mass: a slow wave runs through OG (period TL, seamless)
    ph = 2 * np.pi * (P[:, 0] / 6.5 - t_loop / TL)
    dz = 0.07 * np.sin(ph) + 0.025 * np.sin(2 * ph + 1.3 + P[:, 1])
    dy = 0.03 * np.sin(ph + 0.9)
    dr = 1 + 0.05 * np.sin(ph + 0.4)
    return dz * og, dy * og, np.where(og, dr, 1.0)


def state(t):
    """positions (N,3) and radii (N) at intro time t (0..TI), or loop time t>TI (wraps)."""
    if t >= TI:
        t_loop = (t - TI) % TL
        dz, dy, dr = wave(t_loop)
        pos = np.c_[P[:, 0], P[:, 1] + dy, dz]
        return pos, R * dr
    pos = np.zeros((N, 3))
    rad = R.copy()
    # OG: the snake head passes, the letter swells out of it in place (centre first, edges last), then settles
    GROW = CFG.get("grow", 0.45)
    gr = smooth(t_settle - GROW, t_settle, t)
    tau = t - t_settle
    sw = np.where(tau >= 0, np.exp(-np.maximum(tau, 0) / 0.45) * np.cos(2 * np.pi * np.maximum(tau, 0) / 0.9), 0)
    o_pos = np.c_[P, np.zeros(N)]
    # r2: the letter rises out of the stream from behind (one z offset per guide position) instead of every sphere
    # shrinking on its own (that left ridges between the contour rows while growing)
    o_rad = R * (0.72 + 0.28 * gr) * (1 + 0.22 * sw)
    o_pos[:, 2] += 0.12 * sw * (R / 0.33) - CFG.get("rise", 0.55) * (1 - gr) ** 1.5
    o_pos[gr <= 0] = [0, 0, -400]
    # SPORTS
    q = smooth(ts_sp, ts_sp + DRIP, t)
    s_pos = drip_from + (np.c_[P, np.zeros(N)] - drip_from) * (q**1.6)[:, None]
    s_rad = R * (1 + 0.6 * (1 - q))
    s_pos[q <= 0] = [0, 0, -400]
    pos = np.where(og[:, None], o_pos, s_pos)
    rad = np.where(og, o_rad, s_rad)
    # ease the standing wave in over the last 1.2 s so the intro ends exactly on loop frame 0
    ramp = smooth(TI - 1.2, TI, t)
    dz, dy, dr = wave(t - TI)
    done = og & (t_settle < t - 0.05)
    pos[:, 2] += ramp * dz * done
    pos[:, 1] += ramp * dy * done
    rad = rad * np.where(done, 1 + ramp * (dr - 1), 1)
    return pos, rad


# ---------------------------------------------------------------- scene
def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.experimental.use_new_volume_nodes = True
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "CUDA"
    prefs.get_devices()
    for dv in prefs.devices:
        dv.use = dv.type == "CUDA"
    sc.cycles.device = "GPU"
    sc.cycles.samples = CFG.get("samples", 48)
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 8
    sc.cycles.glossy_bounces = 6
    sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
    sc.render.fps = FPS
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = CFG.get("look", "AgX - Punchy")
    sc.view_settings.exposure = CFG.get("exposure", 0.0)
    sc.render.image_settings.file_format = "PNG"
    w = bpy.data.worlds.new("W")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0, 0, 0, 1)
    bg.inputs[1].default_value = 0

    me = bpy.data.meshes.new("flow")
    me.vertices.add(N + M)
    me.attributes.new("rad", "FLOAT", "POINT")
    ob = bpy.data.objects.new("Flow", me)
    sc.collection.objects.link(ob)

    ng = bpy.data.node_groups.new("LiquidBody", "GeometryNodeTree")
    ng.interface.new_socket(
        "Geometry", in_out="INPUT", socket_type="NodeSocketGeometry"
    )
    ng.interface.new_socket(
        "Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry"
    )
    n = ng.nodes
    l = ng.links
    gi = n.new("NodeGroupInput")
    go = n.new("NodeGroupOutput")
    m2p = n.new("GeometryNodeMeshToPoints")
    attr = n.new("GeometryNodeInputNamedAttribute")
    attr.data_type = "FLOAT"
    attr.inputs["Name"].default_value = "rad"
    sdf = n.new("GeometryNodePointsToSDFGrid")          # true union of spheres (no density summing -> no ridges)
    sdf.inputs["Voxel Size"].default_value = VOX
    g2m = n.new("GeometryNodeGridToMesh"); g2m.inputs["Threshold"].default_value = 0.0   # spheres grown by KF ...
    m2s = n.new("GeometryNodeMeshToSDFGrid"); m2s.inputs["Voxel Size"].default_value = VOX
    m2s.inputs["Band Width"].default_value = int(KF / VOX) + 4
    g2m2 = n.new("GeometryNodeGridToMesh"); g2m2.inputs["Threshold"].default_value = -KF   # ... erode by KF = a liquid fillet where blobs meet
    for g_ in (g2m, g2m2): g_.inputs["Adaptivity"].default_value = 0.0
    ss = n.new("GeometryNodeSetShadeSmooth")
    sm = n.new("GeometryNodeSetMaterial")
    l.new(gi.outputs[0], m2p.inputs["Mesh"])
    l.new(m2p.outputs[0], sdf.inputs["Points"])
    add = n.new("ShaderNodeMath"); add.operation = "ADD"; add.inputs[1].default_value = KF
    l.new(attr.outputs[0], add.inputs[0]); l.new(add.outputs[0], sdf.inputs["Radius"])
    l.new(sdf.outputs[0], g2m.inputs["Grid"])
    if KF > 0:
        l.new(g2m.outputs[0], m2s.inputs["Mesh"])
        l.new(m2s.outputs[0], g2m2.inputs["Grid"])
        l.new(g2m2.outputs[0], ss.inputs["Geometry"])
    else:
        l.new(g2m.outputs[0], ss.inputs["Geometry"])
    l.new(ss.outputs[0], sm.inputs["Geometry"])
    l.new(sm.outputs[0], go.inputs[0])
    sm2 = None
    mod = ob.modifiers.new("Liquid", "NODES")
    mod.node_group = ng
    if CFG.get("smooth", 0):   # removes the marching-cubes terraces that mirror reflections magnify on flat faces
        sm2 = ob.modifiers.new("Smooth", "SMOOTH")
        sm2.factor = CFG.get("smooth", 0.7); sm2.iterations = CFG.get("smooth_it", 6)

    mat = bpy.data.materials.new("CopperChrome")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*CFG.get("base", (0.42, 0.19, 0.09)), 1)
    bsdf.inputs["Metallic"].default_value = 1.0
    bsdf.inputs["Roughness"].default_value = CFG.get("rough", 0.22)
    bsdf.inputs["Coat Weight"].default_value = CFG.get("coat", 0.6)
    bsdf.inputs["Coat Roughness"].default_value = 0.03
    sm.inputs["Material"].default_value = mat

    def area(name, loc, size, energy, color, sx=None):
        dl = bpy.data.lights.new(name, "AREA")
        dl.energy = energy
        dl.color = color
        if sx:
            dl.shape = "RECTANGLE"
            dl.size = size
            dl.size_y = sx
        else:
            dl.size = size
        o = bpy.data.objects.new(name, dl)
        sc.collection.objects.link(o)
        o.location = loc
        c = o.constraints.new("TRACK_TO")
        c.target = tgt
        c.track_axis = "TRACK_NEGATIVE_Z"
        c.up_axis = "UP_Y"
        return o

    tgt = bpy.data.objects.new("Target", None)
    sc.collection.objects.link(tgt)
    E = CFG.get("light", 1.0)
    if CFG.get("studio", "soft") == "strips":
        area("KeyCopper", (-14, 9, 12), 9, 9000 * E, (1.0, 0.52, 0.26), 3)
        area("TopStrip", (2, 16, 4), 26, 5200 * E, (1.0, 0.95, 0.9), 1.2)
        area("RimCool", (10, 4, -10), 8, 7000 * E, (0.75, 0.85, 1.0), 2)
        area("FillLow", (8, -10, 10), 10, 1400 * E, (1.0, 0.7, 0.5), 4)
        area("FrontSoft", (0, 14, 38), 34, CFG.get("front", 9000) * E, (1.0, 0.72, 0.5), 7)
        area("Kicker", (-6, -2, 14), 3, 2500 * E, (1.0, 1.0, 1.0), 14)
    else:
        # soft studio: one big warm key, one cool rim, the rest from a smooth world gradient (reflections without bands)
        area("KeyCopper", (-16, 12, 14), 22, 16000 * E, (1.0, 0.55, 0.28), 14)
        area("RimCool", (12, 8, -12), 18, 9000 * E, (0.8, 0.88, 1.0), 10)
        area("Glint", (5, 12, 24), 7, CFG.get("glint", 6000) * E, (1.0, 0.97, 0.92), 3)
        nt = w.node_tree; nn = nt.nodes
        tc = nn.new("ShaderNodeTexCoord"); sx = nn.new("ShaderNodeSeparateXYZ")
        nt.links.new(tc.outputs["Generated"], sx.inputs[0])
        ramp = nn.new("ShaderNodeValToRGB"); cr = ramp.color_ramp
        cr.elements[0].position = 0.35; cr.elements[0].color = (0, 0, 0, 1)
        cr.elements[1].position = 1.0; cr.elements[1].color = (1.0, 0.86, 0.72, 1)
        mid = cr.elements.new(0.62); mid.color = (0.32, 0.16, 0.08, 1)
        mapr = nn.new("ShaderNodeMapRange"); mapr.inputs[1].default_value = -1; mapr.inputs[2].default_value = 1
        nt.links.new(sx.outputs["Z"], mapr.inputs[0])        # world Z here = toward the camera; Y = up
        nt.links.new(sx.outputs["Y"], mapr.inputs[0])
        nt.links.new(mapr.outputs[0], ramp.inputs[0])
        lp = nn.new("ShaderNodeLightPath"); mix = nn.new("ShaderNodeMixRGB")
        nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs[0])
        nt.links.new(ramp.outputs[0], mix.inputs[1]); mix.inputs[2].default_value = (0, 0, 0, 1)
        nt.links.new(mix.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = CFG.get("world", 1.6)

    camd = bpy.data.cameras.new("Cam")
    camd.lens = 50
    camd.sensor_width = 36
    cam = bpy.data.objects.new("Cam", camd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    D = CFG.get("dist", 35.7)
    el = math.radians(CFG.get("elev", 6))
    cam.location = (0, D * math.sin(el), D * math.cos(el))
    cam.rotation_euler = (-el, 0, 0)
    return sc, ob


def cam_at(t):
    """intro: the camera swings from a raking three-quarter view to the frontal hold (reached at 4.7 s)"""
    k = smooth(0.2, 4.9, t) if t < TI else 1.0
    yaw = math.radians(CFG.get("yaw0", 34)) * (1 - k)
    el = math.radians(CFG.get("elev0", 18) * (1 - k) + CFG.get("elev", 6) * k)
    D = CFG.get("dist0", 16.0) * (1 - k) + CFG.get("dist", 35.7) * k
    cam = bpy.data.objects["Cam"]
    T0 = np.array(CFG.get("tgt0", [-1.0, 0.9, -3.5])) * (1 - k)
    cam.location = (T0[0] + D * math.cos(el) * math.sin(yaw), T0[1] + D * math.sin(el), T0[2] + D * math.cos(el) * math.cos(yaw))
    cam.rotation_euler = (-el, yaw, 0)


def stream(t):
    """the pouring stream as M evenly spaced spheres on the guide (even spacing = a smooth, unlumpy surface)"""
    pos = np.tile([0.0, 0.0, -400.0], (M, 1)); rad = np.full(M, 0.004)
    if t >= TI: return pos, rad
    h = H(t)
    s = np.linspace(h - CFG.get("slen", 14.0), h, M)
    x = np.linspace(0, 1, M)
    prof = RS * (0.45 + 0.55 * np.sin(np.pi * np.clip(x * 0.92, 0, 1)) ** 0.6) * (1 + 0.12 * np.sin(9 * x - 6 * t))
    ok = (s <= GEND) & (s > -1.5)
    g = guide_at(s)
    wob = np.c_[0.13 * np.sin(2.3 * s - 4.1 * t + 0.5), 0.13 * np.cos(1.7 * s - 3.3 * t), 0.10 * np.sin(2.9 * s + 2.0 * t)]
    SE = marks["spiral_end"]
    prof = prof * (1.3 - 0.45 * smooth(SE - 1.5, SE + 1.0, s))            # fat on the spiral, letter-sized on the letters
    prof = np.where((s > SE) & (s < h - 1.0), np.minimum(prof, 0.28), prof)  # behind the head the laid letter is the body
    pos[ok] = (g + wob)[ok]; rad[ok] = prof[ok]
    return pos, rad


def place(ob, t):
    cam_at(t)
    pos, rad = state(t)
    sp_, sr_ = stream(t)
    pos = np.r_[pos, sp_]; rad = np.r_[rad, sr_]
    me = ob.data
    me.vertices.foreach_set("co", pos.astype(np.float32).ravel())
    me.attributes["rad"].data.foreach_set(
        "value", np.maximum(rad, 0.004).astype(np.float32)
    )
    me.update()


sc, ob = build()
mode = argv[0]
if mode == "still":
    out = os.path.join(HERE, CFG.get("stilldir", "stills"))
    os.makedirs(out, exist_ok=True)
    pct = int(CFG.get("pct", 50))
    sc.render.resolution_percentage = pct
    for ts in argv[1:]:
        place(ob, float(ts))
        sc.render.filepath = os.path.join(out, f"t{float(ts):05.2f}.png")
        bpy.ops.render.render(write_still=True)
elif mode == "seq":
    a, b, out = int(argv[1]), int(argv[2]), argv[3]
    os.makedirs(out, exist_ok=True)
    sc.render.resolution_percentage = int(CFG.get("pct", 100))
    for f in range(a, b + 1):
        fp = os.path.join(out, f"f{f:04d}.png")
        if os.path.exists(fp):
            continue
        place(ob, f / FPS)
        sc.render.filepath = fp
        bpy.ops.render.render(write_still=True)
if CFG.get("save"):
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "liquid_v11.blend"))
