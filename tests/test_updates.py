import importlib.util
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

import updates

spec = importlib.util.spec_from_file_location(
    "sign_update", Path(__file__).resolve().parents[1] / "packaging/sign_update.py"
)
signer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(signer)


major, minor, patch_number = updates.version(updates.BASE)
NEXT = f"{major}.{minor}.{patch_number + 1}"
LATER = f"{major}.{minor + 1}.0"


class OfflineUpdates(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.src = self.root / "dist"
        self.src.mkdir()
        for name, value in [
            ("index.html", "<head></head>"),
            ("app.js", "start()"),
            ("style.css", "body{}"),
        ]:
            (self.src / name).write_text(value)
        self.key = Ed25519PrivateKey.generate()
        self.pub = self.key.public_key().public_bytes_raw()
        self.manager = self.restart()
        timer = patch("updates.threading.Timer")
        self.addCleanup(timer.stop)
        self.timer = timer.start()

    def restart(self):
        return updates.Updates(self.root, self.pub)

    def package(self, ver=NEXT, platform=updates.PLATFORM):
        return signer.bundle(self.src, ver, platform, self.key)

    def install(self, ver=NEXT):
        data = self.package(ver)
        digest = self.manager.request("check", data)["digest"]
        self.manager.request("apply", data, digest)
        return digest

    def test_validate_before_switch(self):
        valid = self.package()
        for bad in [
            valid[:-1],
            valid[:-1] + bytes([valid[-1] ^ 1]),
            self.package(updates.BASE),
            self.package("8.4.99"),
            self.package(platform="other"),
            b"{}",
            self.package("8.6"),
        ]:
            with self.assertRaises(ValueError):
                self.manager.request("check", bad)
        with self.assertRaises(ValueError):
            self.manager.request("apply", valid, "wrong")
        self.assertIsNone(self.manager.assets()[0])
        (self.src / "bad.exe").write_text("x")
        with self.assertRaises(ValueError):
            self.manager.request("check", self.package())

    def test_confirm_then_failure_reverts_to_previous_even_after_restart(self):
        digest = self.install()
        self.assertEqual(self.restart().current, updates.BASE)
        self.assertEqual(self.manager.assets()[0]["app.js"], b"start()")
        with self.assertRaises(ValueError):
            self.manager.request("confirm", confirmation="wrong")
        self.manager.request("confirm", confirmation=digest)
        self.manager.rollback(digest)
        self.manager = self.restart()
        self.assertEqual(self.manager.current, NEXT)
        self.install(LATER)
        self.assertEqual(self.restart().current, NEXT)
        args, kw = self.timer.call_args
        args[1](*kw["args"])
        self.assertEqual(self.manager.current, NEXT)
        self.assertEqual(self.manager.pending, "")
        self.assertEqual(self.restart().current, NEXT)

    def test_tampering_on_disk_falls_back_to_bundled_game(self):
        digest = self.install()
        self.manager.request("confirm", confirmation=digest)
        (self.manager.root / (digest + ".ssupdate")).write_bytes(b"changed")
        self.assertEqual(self.restart().current, updates.BASE)

    def test_damaged_confirmed_bundle_uses_last_valid_signed_version(self):
        first = self.install()
        self.manager.request("confirm", confirmation=first)
        second = self.install(LATER)
        self.manager.request("confirm", confirmation=second)
        (self.manager.root / (second + ".ssupdate")).write_bytes(b"truncated")
        restored = self.restart()
        self.assertEqual(restored.current, NEXT)
        self.assertEqual(restored.active, first)
        self.assertFalse(restored.pending)
        (self.manager.root / (first + ".ssupdate")).unlink()
        self.assertEqual(self.restart().current, updates.BASE)

    def test_interrupted_write_before_activation_keeps_confirmed_version(self):
        first = self.install()
        self.manager.request("confirm", confirmation=first)
        with patch.object(self.manager, "write", side_effect=OSError("disk full")):
            with self.assertRaises(OSError):
                self.install(LATER)
        self.assertFalse(self.manager.pending)
        self.assertEqual(self.manager.current, NEXT)
        self.assertEqual(self.restart().current, NEXT)
        self.manager.state.write_bytes(b'{"active":')
        self.assertEqual(self.restart().current, updates.BASE)
