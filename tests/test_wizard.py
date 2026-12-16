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
                r.request("default", "stop", {})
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
