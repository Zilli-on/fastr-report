"""python vergleich_fps.py <url alt> <url neu> [runden] [sekunden] : both versions in turn on both graphics cards, same moving pointer, nothing is read back. Frame rate, slow frames, lost graphics contexts and how long until the graphics are back; CPU load before each run"""
import json, subprocess, sys
from playwright.sync_api import sync_playwright
old, new = sys.argv[1:3]; rounds = int(sys.argv[3]) if len(sys.argv) > 3 else 3; sec = int(sys.argv[4]) if len(sys.argv) > 4 else 30
load = lambda: subprocess.run(["powershell.exe", "-NoProfile", "-Command", "(Get-CimInstance Win32_Processor).LoadPercentage"], capture_output=True, text=True).stdout.strip()
RUN = """async sec => { const c = document.getElementById('lava-canvas'), R = { lost: [], back: [] }; let t = 0; c.addEventListener('webglcontextlost', e => { t = performance.now(); R.lost.push(e.statusMessage || '?'); }); c.addEventListener('webglcontextrestored', () => R.back.push(Math.round(performance.now() - t)));
  const T = [], t0 = performance.now(); let l = t0; await new Promise(r => requestAnimationFrame(function f(n) { T.push(n - l); l = n; const k = (n - t0) / 1000; dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: 720 + Math.sin(k * 2.1) * 560, clientY: 450 + Math.cos(k * 1.7) * 300 })); k < sec ? requestAnimationFrame(f) : r(); }));
  const d = T.slice(3).sort((a, b) => a - b); const g = d.filter(x => x < 500); return { fps_ohne_aussetzer: +(1000 / (g.reduce((a, b) => a + b) / g.length)).toFixed(1), fps: +(1000 / (d.reduce((a, b) => a + b) / d.length)).toFixed(1), langsame: d.filter(x => x > 25).length, ueber50ms: d.filter(x => x > 50).length, laengstes_ms: Math.round(d.at(-1)), qualitaet: __lava.quality, ...R }; }"""
with sync_playwright() as p:
    for i in range(rounds):
        for g, flag in (("intel", "--force_low_power_gpu"), ("nvidia", "--force_high_performance_gpu")):
            for name, u in (("alt", old), ("neu", new)):
                cpu = load()
                b = p.chromium.launch(channel="chrome", headless=True, args=["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11", flag]); pg = b.new_page(viewport={"width": 1440, "height": 900}); pg.goto(u); pg.wait_for_function("window.__lava", timeout=60000); pg.wait_for_timeout(1500); print(name, g, f"CPU vorher {cpu} %", json.dumps(pg.evaluate(RUN, sec)), flush=True); b.close()
