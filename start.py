#!/usr/bin/env python3
"""Start Schrittstadt locally and keep a stable browser storage origin."""

import argparse
import functools
import io
from urllib.parse import urlsplit
import json
import os
import sys
import shutil
import subprocess
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import urllib.request
import webbrowser
from bridge import bridge, profile_dir, DATA
from updates import Updates, LIMIT
import wizard


class Game(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        # The windowed Windows launcher has no stderr. Logging must not abort a response.
        if sys.stderr is not None:
            super().log_message(fmt, *args)

    def guess_type(self, path):
        if str(path).endswith(".js"):
            return "text/javascript"
        return super().guess_type(path)

    def send_head(self):
        files, pending = updates.assets()
        if files is None:
            return super().send_head()
        name = urlsplit(self.path).path.removeprefix("/") or "index.html"
        if name not in files:
            self.send_error(404)
            return
        data = files[name]
        if name == "index.html" and pending:
            # The watchdog survives a parse error in the new application.
            script = f'<script>window.updateTicket="{pending}";window.updateTimer=setTimeout(()=>location.reload(),48000)</script>'
            data = data.replace(b"<head>", b"<head>" + script.encode(), 1)
        self.send_response(200)
        self.send_header("Content-Type", self.guess_type(name))
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        return io.BytesIO(data)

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
            if self.path.startswith("/updates/"):
                length = int(self.headers.get("Content-Length", "0"))
                if not 0 <= length <= LIMIT:
                    raise ValueError("Die Updatedatei ist zu groß.")
                command = self.path[9:]
                if command == "apply" and bridge.current.server:
                    raise ValueError("Bitte zuerst den Empfang beenden.")
                result = updates.request(
                    command,
                    self.rfile.read(length),
                    self.headers.get("X-Confirmation", ""),
                )
            elif self.path == "/quit":
                if bridge.current.server:
                    raise ValueError("Bitte zuerst den Empfang beenden.")
                result = {"ok": True}
            elif self.path.startswith("/setup/"):
                length = int(self.headers.get("Content-Length", "0"))
                if not 0 <= length <= 1024 or (
                    bridge.current.server and self.path != "/setup/phone-firewall"
                ):
                    raise ValueError("Bitte zuerst den Empfang beenden.")
                body = json.loads(self.rfile.read(length) or b"{}")
                if not isinstance(body, dict):
                    raise ValueError("Ungültige Eingabe.")
                result = wizard.handle(profile, self.path[7:], body)
            elif self.path.startswith(("/watch/", "/watch-v2/")):
                result = bridge.request(
                    profile, self.path.split("/", 2)[2], self.headers
                )
            else:
                self.send_error(404)
                return
        except FileNotFoundError:
            result = {"error": "Bitte zuerst das Handy koppeln oder die Uhr einrichten."}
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
        if self.path == "/quit" and result.get("ok"):
            self.server.shutdown()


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
        f'[Desktop Entry]\nType=Application\nName=Schrittstadt\nExec="{path}" --appimage-extract-and-run\nIcon={icon}\nCategories=Game;SportsGame;\n'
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
    updates = Updates(DATA / "updates")
    with server:
        print(f"Schrittstadt läuft auf {url}  •  Beenden mit Strg+C", flush=True)
        if not options.no_browser:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
