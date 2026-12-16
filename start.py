#!/usr/bin/env python3
"""Start Schrittstadt locally and keep a stable browser storage origin."""

import argparse
import functools
import json
import os
import sys
import shutil
import subprocess
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import urllib.request
import webbrowser
from bridge import bridge, profile_dir
import wizard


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
            profile = self.headers.get("X-Profile", "default")
            profile_dir(profile)
            if self.path.startswith("/setup/"):
                length = int(self.headers.get("Content-Length", "0"))
                if not 0 <= length <= 1024 or bridge.current.server:
                    raise ValueError("Bitte zuerst den Empfang beenden.")
                body = json.loads(self.rfile.read(length) or b"{}")
                if not isinstance(body, dict):
                    raise ValueError("Ungültige Eingabe.")
                result = wizard.handle(profile, self.path[7:], body)
            elif self.path.startswith("/watch/"):
                result = bridge.request(profile, self.path[7:], self.headers)
            else:
                self.send_error(404)
                return
        except FileNotFoundError:
            result = {"error": "Bitte die Uhr zuerst über den Assistenten einrichten."}
        except (ValueError, subprocess.TimeoutExpired) as error:
            result = {
                "error": str(error)
                if isinstance(error, ValueError)
                else "Zeitüberschreitung. Uhr und WLAN prüfen."
            }
        except OSError:
            result = {
                "error": "Empfänger nicht erreichbar. PC-Adresse und WLAN im Assistenten prüfen."
            }
        data = json.dumps(result).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


def desktop_entry():
    # Keep shortcuts outside the read-only AppImage mount.
    if not getattr(sys, "frozen", False) or not os.environ.get("APPIMAGE"):
        return
    apps = Path.home() / ".local/share/applications"
    apps.mkdir(parents=True, exist_ok=True)
    icon = apps / "schrittstadt.png"
    shutil.copyfile(site / "icon.png", icon)
    path = os.environ["APPIMAGE"].replace("%", "%%")
    if any(c in path for c in '\n\r"`$\\'):
        return
    entry = apps / "schrittstadt.desktop"
    entry.write_text(
        f'[Desktop Entry]\nType=Application\nName=Schrittstadt\nExec="{path}"\nIcon={icon}\nCategories=Game;SportsGame;\n'
    )
    entry.chmod(0o755)
    if shutil.which("xdg-user-dir"):
        desktop = Path(
            subprocess.check_output(["xdg-user-dir", "DESKTOP"], text=True).strip()
        )
        if desktop.is_dir() and desktop != Path.home() and desktop.is_absolute():
            shutil.copy(entry, desktop / entry.name)


site = Path(__file__).resolve().parent / "dist"
port = int(os.environ.get("SCHRITTSTADT_PORT", "8731"))
url = f"http://127.0.0.1:{port}/"
parser = argparse.ArgumentParser(description="Schrittstadt lokal starten")
parser.add_argument("--no-browser", action="store_true")
options = parser.parse_args()
if not options.no_browser:
    try:
        desktop_entry()
    except (OSError, subprocess.SubprocessError):
        pass
handler = functools.partial(Game, directory=site)
try:
    server = ThreadingHTTPServer(("127.0.0.1", port), handler)
except OSError:
    try:
        with urllib.request.urlopen(url, timeout=2) as response:
            if b"<title>Schrittstadt</title>" not in response.read(2048):
                raise ValueError()
    except (OSError, ValueError):
        raise SystemExit(
            f"Port {port} ist belegt. Bitte zuerst die andere Anwendung beenden."
        )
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
