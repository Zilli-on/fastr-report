"""python fps.py <url> [gpu: intel|nvidia] : 20 s real rAF with a moving pointer"""
import sys, json
from playwright.sync_api import sync_playwright
url=sys.argv[1]; g=sys.argv[2] if len(sys.argv)>2 else 'intel'
A=["--enable-gpu","--ignore-gpu-blocklist","--use-angle=d3d11"]+(["--force_high_performance_gpu"] if g=='nvidia' else ["--force_low_power_gpu"])
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",headless=True,args=A); pg=b.new_page(viewport={"width":1440,"height":900})
    pg.on("pageerror",lambda e:print("E",e)); pg.goto(url); pg.wait_for_function("window.__lava"); pg.wait_for_timeout(1500)
    print(json.dumps(pg.evaluate("""async()=>{const gl=document.createElement('canvas').getContext('webgl2');const e=gl.getExtension('WEBGL_debug_renderer_info');
     const T=[];let l=performance.now();const t0=l;await new Promise(r=>{(function f(n){T.push(n-l);l=n;const k=(n-t0)/1000;
     dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',clientX:720+Math.sin(k*2.1)*560,clientY:450+Math.cos(k*1.7)*300}));
     if(window.__scroll)scrollTo({top:(document.documentElement.scrollHeight-innerHeight)*(.5-.5*Math.cos(k/20*6.283)),behavior:'instant'});
     k<20?requestAnimationFrame(f):r()})(l)});const wi=T.indexOf(Math.max(...T.slice(3)));const d=T.slice(3).sort((a,b)=>a-b),m=d.reduce((a,b)=>a+b)/d.length;
     return{gpu:gl.getParameter(e.UNMASKED_RENDERER_WEBGL),fps:+(1000/m).toFixed(1),p5:+(1000/d[d.length*.95|0]).toFixed(1),worstMs:+d.at(-1).toFixed(1),worstAtS:+(T.slice(0,wi).reduce((a,b)=>a+b,0)/1000).toFixed(1),over50ms:d.filter(x=>x>50).length,quality:__lava.quality,n:__lava.n}}""".replace("window.__scroll","true" if 'scroll' in sys.argv else "false")))); b.close()
