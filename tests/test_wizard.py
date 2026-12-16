from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import bridge
import wizard

other = "11111111-2222-4333-a444-555555555555"


class SetupTests(unittest.TestCase):
    def test_isolation_and_legacy(self):
        with tempfile.TemporaryDirectory() as d, patch.object(bridge, "DATA", Path(d)):
            old = bridge.provision("127.0.0.1")
            self.assertEqual(old, bridge.provision("127.0.0.1"))
            self.assertNotEqual(old, bridge.provision("127.0.0.1", other))
            r = bridge.Receivers()
            with patch.object(bridge, "PORT", 0):
                r.request("default", "start", {})
                with self.assertRaises(ValueError):
                    r.request(other, "poll", {})
                listener = r.current.server
                r.request("default", "stop", {})
                self.assertEqual(listener.socket.fileno(), -1)
                self.assertFalse(r.current.worker.is_alive())
                self.assertEqual(r.request(other, "start", {})["sample"], None)
                r.request(other, "stop", {})
            with self.assertRaises(ValueError):
                bridge.profile_dir("../default")

    def test_lan_and_pairing(self):
        for v in [
            "1.2.3.4:42",
            "localhost:5555",
            "127.0.0.1:42",
            "192.168.1.1:0",
            "10.0.0.1:70000",
            "10.0.0.1:4;id",
        ]:
            with self.assertRaises(ValueError):
                wizard.endpoint(v)
        with patch.object(wizard, "adb", return_value="Successfully paired") as call:
            wizard.handle(
                other, "pair", dict(address="192.168.0.3:1234", code="000001")
            )
            call.assert_called_once_with("pair", "192.168.0.3:1234", secret="000001\n")

    def test_device_ownership_and_private_provisioning(self):
        device = "192.168.9.4:44129"
        identity = "aaaaaaaaaaaaaaaa"
        installs = []

        def fake_adb(*args, **kw):
            if args[0] == "connect":
                return "connected"
            if "features" in args:
                return "feature:android.hardware.type.watch"
            if "android_id" in args:
                return identity
            if "install" in args:
                installs.append(args)
                return "Success"
            if args[-1] == "sh":
                self.assertIn("--es token ", kw["secret"])
                self.assertNotIn("--es", args)
                return "Status: ok"
            raise AssertionError(args)

        with (
            tempfile.TemporaryDirectory() as d,
            patch.object(bridge, "DATA", Path(d)),
            patch.object(wizard, "DATA", Path(d)),
            patch.object(wizard, "adb", side_effect=fake_adb),
            patch.object(wizard, "address_for", return_value="192.168.9.2"),
        ):
            wizard.install("default", device)
            with self.assertRaises(ValueError):
                wizard.install(other, device)
            identity = "bbbbbbbbbbbbbbbb"
            with self.assertRaises(ValueError):
                wizard.install("default", device)
            wizard.install(other, device)
            self.assertEqual(len(installs), 2)
            self.assertNotEqual(
                (bridge.profile_dir(other) / "watch.token").read_bytes(),
                (bridge.profile_dir("default") / "watch.token").read_bytes(),
            )
