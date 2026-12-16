import unittest

from bridge import Bridge, archive_valid


class ArchiveTests(unittest.TestCase):
    def setUp(self):
        self.b = Bridge()
        self.file = dict(
            id="a" * 32,
            date=1700000000000,
            stride=70,
            points=[[0, 0, 0, False], [1300, 2, 99, False], [3000, 2, 103, True]],
        )

    def test_validate(self):
        self.assertTrue(archive_valid(self.file))
        for bad in (
            [],
            [[1000, 2, 80, False], [800, 1, 80, False]],
            [[1, 1, 310, True]],
            [[2, 1, 1, 1]],
        ):
            self.assertFalse(archive_valid(dict(self.file, points=bad)))

    def test_ack_only_after_commit(self):
        b = self.b
        self.assertEqual(b.archive(self.file), 202)
        b.acknowledge("b" * 32)
        self.assertEqual(b.archive(self.file), 202)
        self.assertEqual(b.poll()["archive"], self.file)
        b.acknowledge(self.file["id"])
        self.assertIsNone(b.poll()["archive"])
        self.assertEqual(b.archive(self.file), 204)

    def test_active_priority_and_replay_after_restart(self):
        b = self.b
        second = dict(self.file, id="b" * 32)
        b.archive(self.file)
        b.archive(second)
        b.latest = dict(id=second["id"])
        self.assertEqual(b.poll()["archive"], second)
        b.acknowledge(second["id"])
        self.assertEqual(b.poll()["archive"], self.file)
        self.assertEqual(Bridge().archive(second), 202)


class PhoneTests(unittest.TestCase):
    def test_phone_pairing_is_scoped_single_use_and_persistent(self):
        import base64
        import hmac
        import tempfile
        from pathlib import Path
        from unittest.mock import patch
        import bridge

        with tempfile.TemporaryDirectory() as folder, patch.object(bridge, "DATA", Path(folder)), patch.object(bridge, "PORT", 0):
            receivers = bridge.Receivers()
            with self.assertRaises(ValueError):
                receivers.request("default", "phone", {"X-Phone": "8.8.8.8"})
            with patch("bridge.socket.socket.connect"), patch("bridge.socket.socket.getsockname", return_value=("127.0.0.1", 0)):
                setup = receivers.request("default", "phone", {"X-Phone": "192.168.1.20"})
            current = receivers.current
            try:
                raw = base64.b32decode(setup["code"].replace("-", "") + "====")
                def derive(role):
                    return hmac.digest(raw[4:], (role + current.pin).encode(), "sha256").hex()
                self.assertIsNone(current.pair_phone("wrong"))
                self.assertEqual(current.pair_phone(derive("phone"), "step"), derive("server"))
                self.assertEqual(current.poll()["sensor"], "step")
                self.assertIsNone(current.pair_phone(derive("phone")))
                auth = ("Bearer " + derive("token")).encode()
                self.assertTrue(current.authorized(auth))
                self.assertTrue(current.authorized(current.auth))
                self.assertFalse(current.authorized(b"Bearer invalid"))
            finally:
                current.stop()
            reopened = Bridge()
            reopened.start()
            try:
                self.assertTrue(reopened.authorized(auth))
            finally:
                reopened.stop()

    def test_auto_pair_uses_private_route_and_expires(self):
        import bridge
        from unittest.mock import patch

        b = Bridge()
        with patch("bridge.socket.socket.connect"), patch("bridge.socket.socket.getsockname", return_value=("203.0.113.1", 0)):
            with self.assertRaises(ValueError):
                b.phone_code("default", "auto")
        with patch("bridge.socket.socket.connect"), patch("bridge.socket.socket.getsockname", return_value=("192.168.1.7", 0)), patch("bridge.provision"), patch.object(b, "start"):
            self.assertEqual(b.phone_code("default", "auto")["host"], "192.168.1.7")
        self.assertTrue(b.poll()["pairing"])
        b.pair_until = 0
        self.assertFalse(b.poll()["pairing"])
        self.assertIsNone(b.pair_phone("expired"))

    def test_stride_stays_fixed_and_source_does_not_change(self):
        b = Bridge()
        b.server = object()
        packet = dict(id="c"*32, elapsed=1000, steps=2, bpm=0, stopped=False)
        self.assertTrue(b.accept(packet, True, "73.19999694824219"))
        self.assertTrue(b.accept(dict(packet, elapsed=2000), True, "90"))
        self.assertEqual(b.poll()["sessionStride"], 73.2)
        self.assertTrue(b.poll()["samplePhone"])
        self.assertFalse(b.accept(packet, False))
        self.assertFalse(b.poll()["pairedNow"])
        b.poll({"X-Stride": "999"})
        self.assertEqual(b.stride, "70")

    def test_older_phone_and_watch_need_no_session_header(self):
        for phone in (True, False):
            b = Bridge()
            b.server = object()
            packet = dict(id="c"*32, elapsed=1000, steps=2, bpm=0, stopped=False)
            self.assertTrue(b.accept(packet, phone))
            self.assertIsNone(b.poll()["sessionStride"])
            self.assertEqual(b.poll()["samplePhone"], phone)
