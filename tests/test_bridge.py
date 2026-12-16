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
