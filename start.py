#!/usr/bin/env python3
"""Start Schrittstadt locally and keep a stable browser storage origin."""

import argparse
import functools
import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import urllib.request
import webbrowser
from bridge import bridge


class Game(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_POST(self):
        if (
            self.headers.get("Host") != f"127.0.0.1:{port}"
            or self.headers.get("X-Schrittstadt") != "watch"
            or self.headers.get("Origin") != url.rstrip("/")
        ):
            self.send_error(403)
            return
        try:
            if self.path == "/watch/start":
                bridge.start()
            elif self.path == "/watch/stop":
                bridge.stop()
            elif self.path == "/watch/ack":
                bridge.acknowledge(self.headers.get("X-Archive", ""))
            elif self.path != "/watch/poll":
                self.send_error(404)
                return
            result = bridge.poll(self.headers)
        except FileNotFoundError:
            result = {"error": "Bitte zuerst die Uhr mit ./uhr.py einrichten."}
        except OSError:
            result = {"error": "Empfänger nicht erreichbar. Rechneradresse mit ./uhr.py aktualisieren."}
        data = json.dumps(result).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


site = Path(__file__).resolve().parent / "dist"
port = 8731
url = f"http://127.0.0.1:{port}/"
parser = argparse.ArgumentParser(description="Schrittstadt lokal starten")
parser.add_argument("--no-browser", action="store_true")
options = parser.parse_args()
handler = functools.partial(Game, directory=site)
try:
    server = ThreadingHTTPServer(("127.0.0.1", port), handler)
except OSError:
    try:
        with urllib.request.urlopen(url, timeout=2) as response:
            if b"<title>Schrittstadt</title>" not in response.read(2048):
                raise ValueError()
    except (OSError, ValueError):
        raise SystemExit(f"Port {port} ist belegt. Bitte zuerst die andere Anwendung beenden.")
    print("Schrittstadt läuft bereits auf", url)
    if not options.no_browser:
        webbrowser.open(url)
else:
    with server:
        print(f"Schrittstadt läuft auf {url}  •  Beenden mit Strg+C", flush=True)
        if not options.no_browser:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
