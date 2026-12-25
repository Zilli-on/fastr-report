"""python serve.py <ordner> <port> : a folder as a site, never cached. Prints its PID; stop it by that PID"""
import http.server, os, sys
R = os.path.abspath(sys.argv[1])
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp'}
    def __init__(s, *a): super().__init__(*a, directory=R)
    def end_headers(s): s.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(s, *a): pass
print(os.getpid(), flush=True); http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[2])), H).serve_forever()
