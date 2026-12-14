import json

from fastapi.testclient import TestClient

from backend.api import create_app
from backend.config import Settings
from scripts.lab import OUT, snapshots


def test_reproducible_lab_and_atomic_reimport(tmp_path):
    assert [json.loads(p.read_bytes()) for p in sorted(OUT.glob("*.json"))] == snapshots()
    settings = Settings("sqlite:///" + (tmp_path / "lab.db").as_posix(), "a" * 43, "v" * 43)
    with TestClient(
        create_app(settings),
        base_url="http://localhost",
        headers={"Authorization": "Bearer " + settings.admin},
    ) as client:
        assert client.post("/api/lab", json={}).status_code == 201
        audits = client.get("/api/catalog").json()["audits"]
        assert len(audits) == 8 and all(a["lab"] for a in audits)
        assert client.post("/api/lab", json={}).status_code == 409
        assert audits == client.get("/api/catalog").json()["audits"]
        assert "regression" in {r["type"] for r in client.get("/api/compare/6/7").json()["changes"]}
