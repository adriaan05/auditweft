import shutil
import subprocess
from pathlib import Path

import pytest

from backend.engine import ROOT, Snapshot, assess, decode, load_rules
from collectors import linux


@pytest.mark.parametrize(
    ("config", "expected"),
    [
        ("PermitRootLogin yes", True),
        ("permitrootlogin = no # policy", False),
        ("Include other.conf\nPermitRootLogin yes", None),
        ("Match User example\nPermitRootLogin yes", None),
        ("PermitRootLogin no\nPermitRootLogin yes", None),
        ("", None),
    ],
)
def test_ssh_ambiguity(config, expected):
    assert linux.ssh_policy(config) is expected


def test_local_fields(tmp_path, monkeypatch):
    file = tmp_path / "accounts"
    file.write_text("root:x:0:0::/:/bin/sh\nsecondary:x:0:0::/:/bin/sh\n")
    assert linux.count_extra_root(file) == 1
    file.write_text("bad")
    with pytest.raises(ValueError):
        linux.count_extra_root(file)
    monkeypatch.setattr(linux, "command", lambda *args: "Status: inactive")
    assert linux.ufw() is False
    monkeypatch.setattr(linux, "command", lambda *args: "unknown")
    with pytest.raises(ValueError):
        linux.active("cups.service")


def test_no_implicit_authorization(tmp_path):
    import sys

    result = subprocess.run(
        [
            sys.executable,
            str(ROOT / "collectors/linux.py"),
            "--scope",
            "lab",
            "--asset",
            "x",
            "--out",
            str(tmp_path / "out"),
        ],
        capture_output=True,
    )
    assert result.returncode != 0 and not (tmp_path / "out").exists()


@pytest.mark.skipif(not shutil.which("pwsh"), reason="PowerShell is required")
def test_mocked_windows_collectors(tmp_path: Path):
    subprocess.run(
        [
            "pwsh",
            "-NoProfile",
            "-NonInteractive",
            "-File",
            str(ROOT / "tests/collectors.ps1"),
            str(tmp_path),
        ],
        check=True,
    )
    for name in ("Windows", "Directory"):
        snapshot = Snapshot.model_validate(decode((tmp_path / f"{name}.json").read_bytes()))
        assess(snapshot, load_rules())
        facts = snapshot.assets[0].facts
        if name == "Windows":
            assert facts["firewall_all"] is True and facts["guest_enabled"] is False
            assert facts["rdp_enabled"] is False and "rdp_nla" not in facts
            assert facts["event_log_mib"] == 128 and "hotfix_age_days" not in facts
        else:
            assert facts["admin_never_expires"] == 1 and facts["no_timestamp"] == 1
