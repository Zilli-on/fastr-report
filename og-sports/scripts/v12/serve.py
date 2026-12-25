"""v12 bench: the site plus /proto (the lava alone). Prints its PID; stop it by that PID. Port 47123."""
import http.server, os
P=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(P,'..','..','site')
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp'}
    def translate_path(s,p):
        p=p.split('?')[0]; return os.path.join(P,'proto.html') if p=='/proto' else R+(p if p!='/' else '/index.html')
    def end_headers(s): s.send_header('Cache-Control','no-store'); super().end_headers()
    def log_message(s,*a): pass
print(os.getpid(),flush=True); http.server.ThreadingHTTPServer(('127.0.0.1',47123),H).serve_forever()
