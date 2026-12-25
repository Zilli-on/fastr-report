"""py vergleich.py <ordner> : jede Datei des Ordners per SHA-256 gegen die Vorschau"""
import hashlib,sys,socket,urllib.request,time
from pathlib import Path
_o=socket.getaddrinfo; socket.getaddrinfo=lambda *a,**k:[r for r in _o(*a,**k) if r[0]==socket.AF_INET]
R=Path(sys.argv[1]); ok=n=0
for f in sorted(R.rglob("*")):
    if not f.is_file() or f.name=="_headers": continue
    p=f.relative_to(R).as_posix(); u="https://og-sports-preview.fdambock.workers.dev/"+("" if p=="index.html" else p)+"?t="+str(int(time.time())); q=urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"curl/8"}),timeout=60); b=q.read(); n+=1; s=hashlib.sha256(b).digest()==hashlib.sha256(f.read_bytes()).digest(); ok+=s
    if not s: print("ANDERS",p)
    if p=="index.html": print("x-robots-tag:",q.headers.get("x-robots-tag"),"| Meta noindex:",b"noindex,nofollow" in b)
print(ok,"von",n,"gleich")
