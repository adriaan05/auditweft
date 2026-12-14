from copy import deepcopy
from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from pypdf import PdfReader

from backend.api import create_app
from backend.config import Settings, local
from backend.contracts import decode
from backend.engine import ROOT
from backend.reports import as_csv

EXAMPLE = decode((ROOT / "examples/directory.json").read_bytes())
ADMIN = {"Authorization": "Bearer " + "a" * 43}
VIEW = {"Authorization": "Bearer " + "v" * 43}


@pytest.fixture
def client(tmp_path):
    settings = Settings("sqlite:///" + (tmp_path / "test.sqlite").as_posix(), "a" * 43, "v" * 43)
    with TestClient(create_app(settings), base_url="http://127.0.0.1", headers=ADMIN) as test:
        yield test


def test_local_keys(tmp_path, monkeypatch):
    monkeypatch.setenv("AUDITWEFT_HOME", str(tmp_path / "private"))
    one = local()
    assert one == local() and one.admin != one.viewer
    with pytest.raises(ValueError):
        Settings(one.url, one.admin, one.admin)


def test_roles_and_origin(client):
    assert client.get("/api/catalog", headers={"Authorization": "bad"}).status_code == 401
    assert client.get("/api/catalog", headers=VIEW).json()["role"] == "viewer"
    assert client.get("/api/activity", headers=VIEW).status_code == 403
    assert client.post("/api/audits", json=EXAMPLE, headers=VIEW).status_code == 403
    assert (
        client.post(
            "/api/audits", json=EXAMPLE, headers={"Sec-Fetch-Site": "cross-site"}
        ).status_code
        == 403
    )
    assert client.get("/api/catalog", headers={"Host": "invalid.test"}).status_code == 400
    assert client.get("/api/catalog").headers["cache-control"] == "no-store"
    assert "frame-ancestors 'none'" in client.get("/api/catalog").headers["content-security-policy"]


def test_import_and_inventory(client):
    profile = deepcopy(EXAMPLE["assets"][0])
    profile.pop("facts")
    profile["ip"] = "192.0.2.2"
    assert client.post("/api/inventory/north", json=profile).status_code == 201
    assert client.post("/api/inventory/north", json=profile).status_code == 409
    assert client.post("/api/audits", json=EXAMPLE).status_code == 201
    assert client.post("/api/audits", json=EXAMPLE).status_code == 409
    catalog = client.get("/api/catalog").json()
    assert catalog["inventory"][0]["profile"] == {**profile, "services": []}
    assert len(catalog["audits"]) == 1
    assert client.get("/api/audits/2").status_code == 404
    assert client.get("/api/reports/1/technical/exe").status_code == 422
    copy = deepcopy(EXAMPLE)
    copy["captured_at"] = "2026-03-02T00:00:00Z"
    copy["assets"][0]["facts"]["min_length"] = 16
    assert client.post("/api/audits", json=copy).status_code == 201
    assert client.get("/api/compare/1/2").json()["changes"][0]["type"] == "resolved"
    assert client.get("/api/compare/2/1").status_code == 422


def test_history_and_concurrent_writes(client):
    client.post("/api/audits", json=EXAMPLE)
    url = "/api/audits/1/north.example/"
    state = {"status": "planned", "revision": 0}
    assert client.patch(url + "AD-002", json=state).status_code == 404
    assert client.patch(url + "AD-001", json=state).status_code == 200
    assert client.patch(url + "AD-001", json=state).status_code == 409
    assert (
        client.patch(url + "AD-001", json={"status": "resolved", "revision": 1}).status_code == 422
    )
    data = client.get("/api/audits/1", headers=VIEW).json()
    assert data["results"][0]["history"][0]["status"] == "planned"
    assert len(client.get("/api/activity").json()) == 2


@pytest.mark.parametrize("audience", ["executive", "technical"])
@pytest.mark.parametrize("fmt", ["pdf", "csv", "json", "html"])
def test_exports(client, audience, fmt):
    client.post("/api/audits", json=EXAMPLE)
    response = client.get(f"/api/reports/1/{audience}/{fmt}", headers=VIEW)
    assert response.status_code == 200
    assert "attachment" in response.headers["content-disposition"]
    if fmt == "pdf":
        reader = PdfReader(BytesIO(response.content))
        text = " ".join(page.extract_text() for page in reader.pages)
        assert "SYNTHETIC LAB" in text
    else:
        text = response.content.decode("utf-8-sig")
    assert "AD-001" in text
    assert ("north.example" in text) == (audience == "technical")
    assert client.get("/api/activity").json()[0]["role"] == "viewer"


def test_rejects_malformed_without_storing_or_echoing(client):
    url = "/api/audits"
    headers = {"Content-Type": "application/json"}
    for body, code in [(b"{", 422), (b'{"x":0,"x":1}', 422), (b" " * 1048577, 413)]:
        assert client.post(url, headers=headers, content=body).status_code == code
    assert client.post(url, content=b"{}").status_code == 415
    for changes in [
        {"schema_version": True},
        {"captured_at": "9999-12-01T10:00:00Z"},
        {"captured_at": "2026-01-01T00:00:00"},
        {"assets": EXAMPLE["assets"] * 2},
        {"token": "private"},
    ]:
        response = client.post(url, json={**EXAMPLE, **changes})
        assert response.status_code == 422 and "private" not in response.text
    for bad in [
        {"ip": "0x1"},
        {"kind": "server"},
        {"id": "<script>"},
        {"facts": {"password": 1}},
        {"os": "=cell()"},
    ]:
        source = deepcopy(EXAMPLE)
        source["assets"][0].update(bad)
        assert client.post(url, json=source).status_code == 422
    assert not client.get("/api/catalog").json()["audits"]
    assert not client.get("/api/activity").json()


def test_formula_guard():
    assert b"'=A1" in as_csv({"summary": {}, "items": [{"x": "=A1"}]})


def test_bounded_ids_stream_and_secret_fields(client):
    assert client.get("/api/audits/" + "9" * 50).status_code == 422
    assert client.get("/api/audits/-10").status_code == 422

    def chunks():
        for _ in range(17):
            yield b" " * 65536

    r = client.post("/api/audits", headers={"Content-Type": "application/json"}, content=chunks())
    assert r.status_code == 413
    assert (
        client.post("/api/audits", json=EXAMPLE, headers={"Content-Encoding": "gzip"}).status_code
        == 415
    )
    assert client.get("/api/audits/1", headers={"Authorization": ""}).status_code == 401


def test_reopen_persistent_store(tmp_path):
    settings = Settings("sqlite:///" + (tmp_path / "restart.db").as_posix(), "a" * 43, "v" * 43)
    with TestClient(create_app(settings), base_url="http://localhost", headers=ADMIN) as first:
        assert first.post("/api/audits", json=EXAMPLE).status_code == 201
        checksum = first.get("/api/audits/1").json()["digest"]
    with TestClient(create_app(settings), base_url="http://localhost", headers=VIEW) as second:
        assert second.get("/api/audits/1").json()["digest"] == checksum


def test_native_start_is_loopback_only(monkeypatch, tmp_path):
    import sys

    from backend import __main__ as cli

    monkeypatch.setenv("AUDITWEFT_HOME", str(tmp_path / "local"))
    monkeypatch.delenv("AUDITWEFT_DATABASE_URL", raising=False)
    monkeypatch.delenv("AUDITWEFT_CONTAINER", raising=False)
    monkeypatch.setattr(sys, "argv", ["backend", "start"])
    seen = {}
    monkeypatch.setattr(cli.uvicorn, "run", lambda app, **opts: seen.update(**opts))
    cli.main()
    assert seen["host"] == "127.0.0.1" and not seen["proxy_headers"]
    monkeypatch.setenv("AUDITWEFT_CONTAINER", "1")
    with pytest.raises(RuntimeError, match="Docker image"):
        cli.main()


def test_validation_help_never_echoes_submitted_keys(client):
    source = deepcopy(EXAMPLE)
    source["assets"][0]["private-field"] = "private-value"
    response = client.post("/api/audits", json=source)
    assert response.status_code == 422
    assert "assets.0" in response.text and "private" not in response.text
