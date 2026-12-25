"""python video.py <ordner> <url> : films of the real page, 30 fps, frame by frame in simulated time (so they show the motion, not the frame
   rate; that is fps.py). The ring is the pointer. ohne-maus, langsam, schnell-und-tippen, scroll, handy"""
import math, os, subprocess, sys
from playwright.sync_api import sync_playwright
out, url = sys.argv[1:3]; only = sys.argv[3:]; os.makedirs(out, exist_ok=True)
RING = "const r=document.createElement('div');r.id='ring';r.style.cssText='position:fixed;z-index:99;width:22px;height:22px;margin:-11px;border:2px solid #fff;border-radius:50%;pointer-events:none;left:-99px';document.body.append(r);window.__at=(x,y)=>{r.style.left=x+'px';r.style.top=y+'px';__lava.pointer(x,y)};1"
smooth = lambda k: k * k * (3 - 2 * k)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"])
    def film(name, sec, act, w=1440, h=900, d=1, pre=0):
        if only and name not in only: return
        pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=d, is_mobile=w < 768, has_touch=w < 768); pg.goto(url); pg.wait_for_function("window.__lava"); pg.wait_for_timeout(500); pg.evaluate(RING); pg.evaluate(f"__lava.advance({pre})")
        f = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:v", "libx264", "-crf", "19", "-pix_fmt", "yuv420p", "-movflags", "+faststart", os.path.join(out, name + ".mp4")], stdin=subprocess.PIPE)
        for i in range(int(sec * 30)): act(pg, i / 30); pg.evaluate("__lava.advance(1/60);__lava.advance(1/60)"); f.stdin.write(pg.screenshot(type="jpeg", quality=92))
        f.stdin.close(); f.wait(); pg.close(); print(name, flush=True)
    film("ohne-maus", 16, lambda pg, t: None)
    film("langsam", 10, lambda pg, t: pg.evaluate(f"__at({720 + 520 * math.sin(t * .75 - 1.5)},{400 + 170 * math.sin(t * 1.1)})"), pre=9)
    def fast(pg, t):
        if t < 4: pg.evaluate(f"__at({720 + 520 * math.cos(t * 7)},{400 + 230 * math.sin(t * 5)})")
        elif t in (7, 9): pg.evaluate(f"__at({620 if t == 7 else 900},380);__lava.pointer(0,0,false);__lava.tap({620 if t == 7 else 900},380)")
        elif abs(t - 4) < .02: pg.evaluate("__lava.pointer(0,0,false)")
    film("schnell-und-tippen", 11, fast, pre=9)
    def scroll(stops, dwell=3.4, go=1.5):
        def act(pg, t):
            k, r = divmod(t, dwell + go); k = int(k); u = smooth(max(0, (r - dwell) / go)) if r > dwell else 0
            pg.evaluate("([a,b,u])=>{const y=i=>{const e=document.getElementById(i),r=e.getBoundingClientRect();return scrollY+r.top+r.height/2-innerHeight/2};scrollTo({top:y(a)+(y(b)-y(a))*u,behavior:'instant'})}", [stops[min(k, 4)], stops[min(k + 1, 4)], u])
        return act
    S = ("start", "verbindung", "fastr", "sportler", "du")
    film("scroll", 27, scroll(S)); film("handy", 27, scroll(S), 390, 844, 2)
    b.close()
