"""python cast.py <ordner> <url> [wartezeit_s] : real-time screencast (CDP) with the same hand for every site: idle, slow, fast, stop, click.
   Writes sheet.jpg (16 frames in time order, pointer drawn in) and the frame rate the page itself reached."""
import base64, io, json, math, os, sys, time
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
out, url = sys.argv[1:3]; wait = float(sys.argv[3]) if len(sys.argv) > 3 else 5; os.makedirs(out, exist_ok=True); fr = []; pos = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"])
    pg = b.new_page(viewport={"width": 1440, "height": 900}); pg.goto(url, wait_until="domcontentloaded", timeout=60000); pg.wait_for_timeout(int(wait * 1000))
    for t in ("Reject", "Decline", "Reject all", "Ablehnen"):
        try: pg.get_by_role("button", name=t).first.click(timeout=300); break
        except Exception: pass
    cd = pg.context.new_cdp_session(pg)
    def on(e): fr.append((time.time(), e["data"])); cd.send("Page.screencastFrameAck", {"sessionId": e["sessionId"]})
    cd.on("Page.screencastFrame", on); cd.send("Page.startScreencast", {"format": "jpeg", "quality": 85, "everyNthFrame": 2}); t0 = time.time()
    def go(f, sec):
        s = time.time()
        while (k := (time.time() - s) / sec) < 1: x, y = f(k); pg.mouse.move(x, y); pos.append((time.time(), x, y)); pg.wait_for_timeout(12)
    pg.wait_for_timeout(4000); marks = {"ruhe": (t0, time.time())}
    a = time.time(); go(lambda k: (200 + 1040 * k, 430 + 130 * math.sin(k * 7)), 4); marks["langsam"] = (a, time.time())
    a = time.time(); go(lambda k: (720 + 520 * math.cos(k * 19), 430 + 210 * math.sin(k * 13)), 2.4); marks["schnell"] = (a, time.time())
    a = time.time(); pg.wait_for_timeout(2200); marks["danach"] = (a, time.time()); go(lambda k: (720, 400), .1)
    a = time.time(); pg.mouse.down(); pg.mouse.up(); pg.wait_for_timeout(1800); marks["klick"] = (a, time.time()); cd.send("Page.stopScreencast"); b.close()
pick = []
for name, n in (("ruhe", 4), ("langsam", 4), ("schnell", 3), ("danach", 2), ("klick", 3)):
    a, z = marks[name]
    for i in range(n): t = a + (z - a) * (i + .5) / n if name != "klick" else a + (.25, .7, 1.6)[i]; pick.append(min(fr, key=lambda f: abs(f[0] - t)))
sh = Image.new("RGB", (4 * 640, 4 * 400))
for i, (t, d) in enumerate(pick):
    im = Image.open(io.BytesIO(base64.b64decode(d))).convert("RGB"); k = im.width / 1440; q = [o for o in pos if o[0] <= t + .02]
    if q and i >= 4: g = ImageDraw.Draw(im); x, y = q[-1][1] * k, q[-1][2] * k; g.ellipse((x - 9, y - 9, x + 9, y + 9), outline="white", width=3); g.ellipse((x - 11, y - 11, x + 11, y + 11), outline="black", width=2)
    sh.paste(im.resize((640, 400), Image.LANCZOS), (i % 4 * 640, i // 4 * 400))
sh.save(os.path.join(out, "sheet.jpg"), quality=90); print(out, "frames", len(fr))
