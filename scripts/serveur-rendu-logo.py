import base64, http.server, os, urllib.parse
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'logo'))  # sert assets/logo/, images dans assets/logo/frames/
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_POST(self):
        q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        dossier = 'frames/' + q.get('d', ['fond'])[0]; os.makedirs(dossier, exist_ok=True)
        data = self.rfile.read(int(self.headers['Content-Length'])).decode()
        open(f"{dossier}/{int(q['n'][0]):03d}.png", 'wb').write(base64.b64decode(data.split(',', 1)[1]))
        self.send_response(200); self.end_headers(); self.wfile.write(b'ok')
http.server.ThreadingHTTPServer(('127.0.0.1', 8093), H).serve_forever()
