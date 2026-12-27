import os
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient


class ShrineLedgerApiTests(unittest.TestCase):
    def setUp(self):
        self.tmpdir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.tmpdir.name) / "test_shrine.db"
        os.environ["SHRINE_DB_PATH"] = str(self.db_path)

        import importlib
        import backend.main as backend_main

        backend_main.DB_PATH = self.db_path
        importlib.reload(backend_main)
        backend_main.init_db()
        self.client = TestClient(backend_main.app)

    def tearDown(self):
        self.tmpdir.cleanup()

    def test_health(self):
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "ok")

    def test_leaderboard_seed_and_create(self):
        initial = self.client.get("/api/leaderboard")
        self.assertEqual(initial.status_code, 200)
        self.assertGreaterEqual(len(initial.json()["entries"]), 3)

        created = self.client.post(
            "/api/leaderboard",
            json={
                "name": "Ren",
                "night": 3,
                "score": 6120,
                "resonance": 14,
                "wish": "Calm waters forever.",
                "crest": "jade",
            },
        )
        self.assertEqual(created.status_code, 201)

        updated = self.client.get("/api/leaderboard").json()["entries"]
        self.assertEqual(updated[0]["name"], "Ren")
        self.assertEqual(updated[0]["score"], 6120)

    def test_wishes_create_and_fetch(self):
        created = self.client.post(
            "/api/wishes",
            json={
                "name": "Hana",
                "message": "Gratitude and bright lanterns.",
                "crest": "sakura",
            },
        )
        self.assertEqual(created.status_code, 201)

        wishes = self.client.get("/api/wishes").json()["wishes"]
        self.assertEqual(wishes[0]["name"], "Hana")
        self.assertEqual(wishes[0]["crest"], "sakura")


if __name__ == "__main__":
    unittest.main()
