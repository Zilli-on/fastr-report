"""jury.py ordner : gut.jpg (Standbild gross), folge1/2.jpg (12 Bilder), zeiger.jpg (nur Zeiger, neutral)"""
import io,sys,math,os
from PIL import Image
from playwright.sync_api import sync_playwright
O=sys.argv[1]; os.makedirs(O,exist_ok=True); U="http://127.0.0.1:%s/?capture"%(sys.argv[2] if len(sys.argv)>2 else 47133)
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",headless=True,args=["--enable-gpu","--ignore-gpu-blocklist","--use-angle=d3d11"]); pg=b.new_page(viewport={"width":1440,"height":900},device_scale_factor=1.5); pg.goto(U); pg.wait_for_function("window.__lava&&window.__comet"); x0,y0,w,h=pg.evaluate("__lava.box")
    S=lambda:Image.open(io.BytesIO(pg.screenshot())).convert("RGB")
    adv=lambda t:pg.evaluate(f"__lava.advance({t});__comet.advance({t})")
    at=lambda x,y:pg.evaluate(f"__comet.look(document.elementFromPoint({x},{y}));__comet.move({x},{y});__comet.advance(1/60);__lava.pointer({x},{y});__lava.advance(1/60)")
    off=lambda:pg.evaluate("__lava.pointer(0,0,false);__comet.off()")
    adv(3); S().save(O+"/stand.jpg",quality=93); I=[]; 
    for i in range(60): at(1380-1300*i/59,820)
    I.append(S()); 
    for i in range(60): at(80+1300*i/59,820)
    I.append(S()); off(); adv(1.5)
    for i in range(24):
        at(x0+w*(.70-.10*i/23),y0+h*(-.3+1.3*i/23)); 
        if i==12: I.append(S())
    I.append(S()); off(); adv(.3); I.append(S()); adv(.5); I.append(S()); adv(2)
    for i in range(80):
        at(x0+w*(.05+.9*i/79),y0+h*(.33+.22*math.sin(i/11)))
        if i in(28,52): I.append(S())
    I.append(S()); off(); adv(.35); I.append(S()); adv(.5); I.append(S()); adv(1.5); I.append(S())
    for n in (0,1):
        sh=Image.new("RGB",(2*1000,3*625))
        for i,m in enumerate(I[n*6:n*6+6]): sh.paste(m.resize((1000,625),Image.LANCZOS),(i%2*1000,i//2*625))
        sh.save(O+f"/folge{n+1}.jpg",quality=90)
    Z=[]; c=lambda x,y:Z.append(Image.open(io.BytesIO(pg.screenshot(clip={"x":x-210,"y":y-130,"width":420,"height":260}))).convert("RGB"))
    for i in range(40): at(300+i*6,740) 
    adv(1); c(560,730); adv(.3); c(560,730)
    for i in range(22): at(534+i*20,740-i*2)
    c(880,700); 
    for i in range(30): a=i/30*4.7; at(974+80*math.sin(a),698-80+80*math.cos(a)); 
    c(930,640); adv(.35); c(930,640); adv(1.2); c(930,640)
    sh=Image.new("RGB",(3*630,2*390)); [sh.paste(m.resize((630,390)),(i%3*630,i//3*390)) for i,m in enumerate(Z)]; sh.save(O+"/zeiger.jpg",quality=92); b.close()
