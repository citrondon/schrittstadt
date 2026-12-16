"""One private HTTPS sensor endpoint. Browser controls stay on loopback."""

import hashlib
import hmac
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import ipaddress
import json
from pathlib import Path
import re
import secrets
import ssl
import datetime as dt
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
import threading
import time

DATA = Path.home() / ".local" / "share" / "schrittstadt"
CERT = DATA / "receiver.pem"
KEY = DATA / "receiver.key"
TOKEN = DATA / "watch.token"
HOST = DATA / "address"
PORT = 8732


def profile_dir(profile):
    if profile == "default":
        return DATA
    if not isinstance(profile, str) or not re.fullmatch(
        r"[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}", profile
    ):
        raise ValueError("Unbekanntes Profil.")
    return DATA / "profiles" / profile


def provision(address, profile="default"):
    folder = profile_dir(profile)
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    cert, key, token, host = (folder / p.name for p in (CERT, KEY, TOKEN, HOST))
    if not cert.exists() or not key.exists():
        private = ec.generate_private_key(ec.SECP256R1())
        subject = x509.Name(
            [x509.NameAttribute(x509.NameOID.COMMON_NAME, "Schrittstadt")]
        )
        now = dt.datetime.now(dt.timezone.utc)
        signed = (
            x509.CertificateBuilder()
            .subject_name(subject)
            .issuer_name(subject)
            .public_key(private.public_key())
            .serial_number(x509.random_serial_number())
            .not_valid_before(now - dt.timedelta(minutes=5))
            .not_valid_after(now + dt.timedelta(days=3650))
            .sign(private, hashes.SHA256())
        )
        key.touch(mode=0o600)
        key.write_bytes(
            private.private_bytes(
                serialization.Encoding.PEM,
                serialization.PrivateFormat.PKCS8,
                serialization.NoEncryption(),
            )
        )
        cert.write_bytes(signed.public_bytes(serialization.Encoding.PEM))
    if not token.exists():
        token.touch(mode=0o600)
        token.write_text(secrets.token_hex(32))
    host.write_text(str(ipaddress.IPv4Address(address)))
    fingerprint = hashlib.sha256(ssl.PEM_cert_to_DER_cert(cert.read_text())).hexdigest()
    return fingerprint, token.read_text()


def validate(packet):
    if not isinstance(packet, dict) or set(packet) - {"paused"} != {
        "id",
        "elapsed",
        "steps",
        "bpm",
        "stopped",
    }:
        return False
    if not isinstance(packet["id"], str) or not re.fullmatch(
        "[0-9a-f]{32}", packet["id"]
    ):
        return False
    if (
        type(packet["stopped"]) is not bool
        or type(packet.get("paused", False)) is not bool
    ):
        return False
    return all(
        type(packet[field]) is int and 0 <= packet[field] <= limit
        for field, limit in [("elapsed", 604800000), ("steps", 5000000), ("bpm", 300)]
    )


def archive_valid(record):
    if not isinstance(record, dict) or set(record) != {
        "id",
        "date",
        "points",
        "stride",
    }:
        return False
    points = record["points"]
    if (
        type(record["date"]) is not int
        or not 0 < record["date"] < 8640000000000000
        or type(record["stride"]) not in (int, float)
        or not 20 <= record["stride"] <= 160
        or not isinstance(points, list)
        or not 1 <= len(points) <= 100000
    ):
        return False
    elapsed = steps = 0
    for p in points:
        if not isinstance(p, list) or len(p) != 4:
            return False
        if not validate(
            dict(
                id=record["id"],
                elapsed=p[0],
                steps=p[1],
                bpm=p[2],
                paused=p[3],
                stopped=False,
            )
        ):
            return False
        if p[0] < elapsed or p[1] < steps:
            return False
        elapsed, steps = p[:2]
    return True


class Receiver(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        bridge = self.server.bridge
        auth = self.headers.get("Authorization", "")
        if self.path not in ("/sample", "/archive") or not hmac.compare_digest(
            auth.encode(), bridge.auth
        ):
            self.send_error(403)
            return
        try:
            length = int(self.headers["Content-Length"])
            if not 0 < length <= (4194304 if self.path == "/archive" else 512):
                raise ValueError()
            packet = json.loads(self.rfile.read(length))
            if self.path == "/archive":
                if not archive_valid(packet):
                    raise ValueError()
                self.send_response(bridge.archive(packet))
                self.end_headers()
                return
            if not validate(packet):
                raise ValueError()
        except (ValueError, TypeError, RecursionError):
            self.send_error(400)
            return
        accepted = bridge.accept(packet)
        self.send_response(204 if accepted else 409)
        if accepted:
            self.send_header("X-World", bridge.world)
            self.send_header("X-Stride", bridge.stride)
            self.send_header("X-Gesture", bridge.gesture)
            if self.headers.get("X-Camera", "").isdigit():
                bridge.camera = self.headers["X-Camera"][:12]
        if accepted and bridge.milestone:
            self.send_header("X-Milestone", bridge.milestone)
            self.send_header("X-Vibrate", bridge.vibrate)
        self.end_headers()


class SecureServer(ThreadingHTTPServer):
    # Perform handshakes in worker threads with a bounded timeout.
    def finish_request(self, request, client_address):
        request.settimeout(4)
        try:
            with self.context.wrap_socket(request, server_side=True) as secure:
                super().finish_request(secure, client_address)
        except OSError:
            pass


class Bridge:
    def __init__(self):
        self.lock = threading.Lock()
        self.server = None
        self.latest = None
        self.received = 0
        self.last_poll = 0
        self.milestone = ""
        self.vibrate = "0"
        self.pending = {}
        self.confirmed = set()
        self.world = self.camera = ""
        self.gesture = "0"
        self.stride = "70"

    def start(self, profile="default"):
        with self.lock:
            self.last_poll = time.monotonic()
            if self.server:
                return
            self.milestone = self.camera = ""
            context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            folder = profile_dir(profile)
            context.load_cert_chain(folder / CERT.name, folder / KEY.name)
            self.auth = ("Bearer " + (folder / TOKEN.name).read_text()).encode()
            address = str(ipaddress.IPv4Address((folder / HOST.name).read_text()))
            server = SecureServer((address, PORT), Receiver)
            server.bridge = self
            server.context = context
            self.server = server
            self.worker = threading.Thread(
                target=self.serve, args=(server,), daemon=True
            )
            self.worker.start()

    def serve(self, server):
        server.timeout = 0.25
        try:
            while self.server is server and time.monotonic() - self.last_poll < 90:
                server.handle_request()
        finally:
            with self.lock:
                server.server_close()
                if self.server is server:
                    self.server = self.latest = None
                    self.pending.clear()

    def stop(self):
        with self.lock:
            worker = self.worker if self.server else None
            self.server = self.latest = None
            self.pending.clear()
        # Windows cannot shutdown() a listening socket. Let handle_request time
        # out and the worker close the listener before another profile binds.
        if worker:
            worker.join()

    def accept(self, packet):
        with self.lock:
            if not self.server:
                return False
            last = self.latest
            if last:
                if last["id"] != packet["id"]:
                    return False
                if (
                    packet["elapsed"] < last["elapsed"]
                    or packet["steps"] < last["steps"]
                ):
                    return False
                if last["stopped"] and packet != last:
                    return False
            self.latest = packet
            self.received = time.monotonic()
            return True

    def archive(self, packet):
        with self.lock:
            if packet["id"] in self.confirmed:
                return 204
            ident = packet["id"]
            if ident not in self.pending and len(self.pending) >= 3:
                return 409
            self.pending[ident] = packet
            return 202

    def acknowledge(self, ident):
        with self.lock:
            if ident in self.pending:
                self.confirmed.add(ident)
                del self.pending[ident]
                if self.latest and self.latest["id"] == ident:
                    self.latest = None

    def poll(self, headers=None):
        with self.lock:
            if headers:
                world = headers.get("X-World", "")
                if re.fullmatch(r"[a-zA-Z0-9%._~-]{0,400}", world):
                    self.world = world
                stride = headers.get("X-Stride", "")
                if re.fullmatch(r"[0-9]{2,3}(?:[.][0-9])?", stride):
                    self.stride = stride
                self.gesture = "1" if headers.get("X-Gesture") == "1" else "0"
                marker = headers.get("X-Milestone", "")
                if re.fullmatch(r"[a-zA-Z0-9%._~-]{0,100}", marker):
                    self.milestone = marker
                    self.vibrate = "1" if headers.get("X-Vibrate") == "1" else "0"
            self.last_poll = time.monotonic()
            latest_id = self.latest["id"] if self.latest else ""
            archive = self.pending.get(latest_id) or next(
                iter(self.pending.values()), None
            )
            return {
                "active": bool(self.server),
                "sample": self.latest,
                "archive": archive,
                "camera": self.camera,
                "age": int((self.last_poll - self.received) * 1000)
                if self.latest
                else None,
            }


class Receivers:
    """One local browser writer. Never expose a previous player's request queue."""

    def __init__(self):
        self.lock = threading.Lock()
        self.owner = None
        self.current = Bridge()

    def request(self, profile, command, headers):
        profile_dir(profile)
        with self.lock:
            if self.owner != profile:
                if self.current.server or command != "start":
                    raise ValueError(
                        "Empfang in einem anderen Profil aktiv oder beendet."
                    )
                self.owner = profile
                self.current = Bridge()
            b = self.current
            if command == "start":
                b.start(profile)
            elif command == "stop":
                b.stop()
            elif command == "ack":
                b.acknowledge(headers.get("X-Archive", ""))
            elif command != "poll":
                raise ValueError("Ungültiger Befehl.")
            return b.poll(headers)


bridge = Receivers()
