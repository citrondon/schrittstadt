"""Signed offline game files. Only verified assets are served, never extracted."""

import hashlib
import io
import json
from pathlib import Path
import re
import sys
import threading
import zipfile

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

BASE = "10.2.1"
PLATFORM = "windows-x86_64" if sys.platform == "win32" else "linux-x86_64"
MAGIC = b"Schrittstadt-Update-1\n"
LIMIT = 16 * 1024**2
PUBLIC = bytes.fromhex(
    "e175da82de53f72b29ff01e5294545ff46939447e7d34972897da06a2464e0f0"
)


def version(s):
    if not isinstance(s, str) or not re.fullmatch(r"[0-9]{1,5}(\.[0-9]{1,5}){2}", s):
        raise ValueError("Versionsnummer ungültig.")
    return tuple(map(int, s.split(".")))


def verify(data, public=PUBLIC, platform=PLATFORM):
    if len(data) > LIMIT or not data.startswith(MAGIC):
        raise ValueError("Keine Schrittstadt-Updatedatei.")
    signature = data[len(MAGIC) : len(MAGIC) + 64]
    payload = data[len(MAGIC) + 64 :]
    try:
        Ed25519PublicKey.from_public_bytes(public).verify(signature, MAGIC + payload)
    except InvalidSignature:
        raise ValueError(
            "Signatur ungültig. Die Datei wurde nicht installiert."
        ) from None
    files = {}
    try:
        with zipfile.ZipFile(io.BytesIO(payload)) as archive:
            entries = archive.infolist()
            if len(entries) > 512 or sum(e.file_size for e in entries) > 2 * LIMIT:
                raise ValueError("Update zu groß.")
            for entry in entries:
                name = entry.filename
                if name in files or (
                    name != "manifest.json"
                    and not re.fullmatch(
                        r"(?:(?:fonts|vendor)/)?[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*\.(?:js|html|css|ttf|txt|png)",
                        name,
                    )
                ):
                    raise ValueError("Ungültiger Dateiinhalt.")
                files[name] = archive.read(entry)
        meta = json.loads(files.pop("manifest.json"))
        if (
            not isinstance(meta, dict)
            or meta.get("host") != 1
            or meta.get("platform") != platform
        ):
            raise ValueError("Falsches Betriebssystem oder neuer Starter erforderlich.")
        version(meta["version"])
        if (
            b"<head>" not in files["index.html"]
            or not files["app.js"]
            or not files["style.css"]
        ):
            raise ValueError("Unvollständiges Update.")
    except (zipfile.BadZipFile, KeyError, RuntimeError, EOFError, json.JSONDecodeError):
        raise ValueError("Unvollständiges Update.") from None
    return meta["version"], files


class Updates:
    def __init__(self, root, public=PUBLIC):
        self.root = Path(root) / PLATFORM
        self.public = public
        self.state = self.root / "active.json"
        self.lock = threading.RLock()
        self.pending = ""
        self.active = ""
        self.current = BASE
        self.files = None
        if self.state.is_file():
            try:
                state = json.loads(self.state.read_text())
                if not isinstance(state, dict):
                    return
            except (OSError, ValueError):
                return
            # A pending bundle never finished booting. For a confirmed one,
            # keep the previous signed version as a second recovery option.
            candidates = [state.get("previous")]
            if not state.get("pending"):
                candidates.insert(0, state.get("active"))
            for digest in candidates:
                if not digest:
                    continue
                try:
                    self.activate(digest)
                    break
                except (OSError, ValueError):
                    continue

    def activate(self, digest):
        if not digest:
            self.active, self.current, self.files = "", BASE, None
            return
        if not isinstance(digest, str) or not re.fullmatch("[0-9a-f]{64}", digest):
            raise ValueError("Ungültiges Update.")
        data = (self.root / (digest + ".ssupdate")).read_bytes()
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError("Beschädigtes Update.")
        ver, files = verify(data, self.public)
        if version(ver) > version(BASE):
            self.active, self.current, self.files = digest, ver, files

    def write(self, active, previous, pending):
        tmp = self.state.with_suffix(".tmp")
        tmp.write_text(
            json.dumps(dict(active=active, previous=previous, pending=pending))
        )
        tmp.replace(self.state)

    def rollback(self, digest):
        with self.lock:
            if self.pending != digest:
                return
            self.active, self.current, self.files = self.previous
            self.pending = ""
            self.write(self.active, "", False)

    def request(self, command, data=b"", confirmation=""):
        with self.lock:
            if command == "status":
                return dict(
                    version=self.current, platform=PLATFORM, pending=bool(self.pending)
                )
            if command == "confirm":
                if not self.pending or self.pending != confirmation:
                    raise ValueError("Update nicht aktiv.")
                self.write(self.active, self.previous[0], False)
                self.pending = ""
                self.previous = None
                return dict(ok=True)
            if command not in ("check", "apply") or self.pending:
                raise ValueError("Update nicht verfügbar.")
            ver, files = verify(data, self.public)
            if version(ver) <= version(self.current):
                raise ValueError("Diese Version ist bereits installiert oder älter.")
            digest = hashlib.sha256(data).hexdigest()
            if command == "apply":
                if confirmation != digest:
                    raise ValueError("Bitte zuerst die Updatevorschau bestätigen.")
                self.root.mkdir(mode=0o700, parents=True, exist_ok=True)
                tmp = self.root / "download.tmp"
                tmp.write_bytes(data)
                tmp.replace(self.root / (digest + ".ssupdate"))
                self.write(digest, self.active, True)
                self.previous = self.active, self.current, self.files
                self.active, self.current, self.files = digest, ver, files
                self.pending = digest
                timer = threading.Timer(45, self.rollback, args=(digest,))
                timer.daemon = True
                timer.start()
            return dict(version=ver, digest=digest)

    def assets(self):
        with self.lock:
            return self.files, self.pending
