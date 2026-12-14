"""Generate the eight fixed Harbor classroom snapshots without observing the host."""

import json
from pathlib import Path
from typing import Any

OUT = Path(__file__).resolve().parents[1] / "examples/lab"


def directory(i: int) -> dict[str, Any]:
    return {
        "id": "harbor.example",
        "platform": "ad",
        "kind": "directory",
        "os": "Active Directory",
        "services": ["Directory", "Kerberos"],
        "department": "IT",
        "criticality": "essential",
        "facts": {
            "min_length": [8, 10, 10, 14, 14, 14, 14, 14][i],
            "lockout_threshold": 0 if i in (0, 1, 6) else 5,
            "reversible_storage": i == 0,
            "history_count": 12,
            "admin_members": [8, 7, 5, 4, 3, 3, 5, 4][i],
            "admin_never_expires": int(i < 4),
            "inactive_90d": [19, 18, 15, 12, 10, 7, 8, 6][i],
            "no_timestamp": 2,
            "never_expires": 3,
            "account_audit": i >= 2,
        },
    }


def windows(i: int, branch: int) -> dict[str, Any]:
    return {
        "id": ["files-01", "finance-ws", "support-ws"][branch],
        "platform": "windows",
        "kind": "server" if not branch else "workstation",
        "os": "Windows Server 2022" if not branch else "Windows 11",
        "ip": f"192.0.2.{10 + branch}",
        "department": ["Operations", "Finance", "Support"][branch],
        "criticality": ["essential", "important", "standard"][branch],
        "services": ["SMB", "Printing"] if not branch else ["Remote desktop"],
        "facts": {
            "firewall_all": i > branch and not (branch == 1 and i >= 6),
            "defender_realtime": i >= 2 or branch == 1,
            "hotfix_age_days": [23, 57, 15][branch] + i,
            "guest_enabled": i < 3 and branch == 1,
            "local_admins": 6 - i // 2 + branch,
            "remote_registry": branch == 0,
            "smb1_server": branch == 0 or i < 2,
            "rdp_enabled": branch != 0,
            "rdp_nla": branch != 2 or i in (4, 5),
            "uac": i >= 1,
            "bitlocker": branch != 1 or i >= 4,
            "event_log_mib": 32 if branch == 2 else 128,
        },
    }


def linux(i: int, branch: int) -> dict[str, Any]:
    return {
        "id": ["edge-01", "ledger-db", "build-02", "archive-01"][branch],
        "platform": "linux",
        "kind": "server",
        "os": "Ubuntu 24.04 LTS",
        "ip": f"198.51.100.{20 + branch}",
        "services": [["HTTPS"], ["PostgreSQL"], ["CI"], ["Backup"]][branch],
        "department": ["Operations", "Finance", "Engineering", "Operations"][branch],
        "criticality": "essential" if branch < 2 else "standard",
        "facts": {
            "passwd_unsafe": False,
            "sshd_configured": True,
            "root_login_yes": i < 3 or (i == 6 and branch == 0),
            "other_uid_zero": int(i < 2 and branch == 3),
            "ufw_active": i >= branch and branch != 3,
            "cups_active": branch == 2,
            "apt_upgrades": [0, 3, 7, 0][branch] if i > 3 else 15,
            "sudoers_unsafe": False,
            "warn_days": 7,
            "journald_active": True,
            "journal_dir": branch != 3 or i in (3, 4, 5),
            **({"accept_redirects": branch == 2} if branch != 0 else {}),
        },
    }


def snapshots() -> list[dict[str, Any]]:
    return [
        {
            "schema_version": 1,
            "lab": True,
            "scope": "harbor",
            "captured_at": f"2026-{i + 1:02d}-10T08:30:00Z",
            "assets": [
                directory(i),
                *[windows(i, j) for j in range(3)],
                *[linux(i, j) for j in range(4)],
            ],
        }
        for i in range(8)
    ]


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True, parents=True)
    for index, snapshot in enumerate(snapshots(), 1):
        (OUT / f"{index:02}.json").write_text(
            json.dumps(snapshot, indent=2) + "\n", encoding="utf-8"
        )
