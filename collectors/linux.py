"""Local read-only Linux measurements. Never read shadow data or invoke a shell."""

import argparse
import json
import os
import re
import stat

# Fixed absolute status commands only.
import subprocess  # nosec B404
import sys
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

Facts = dict[str, int | bool]


def unsafe(path: Path) -> bool:
    """Check basic ownership and write bits without opening policy contents."""
    mode = path.lstat()
    if not stat.S_ISREG(mode.st_mode):
        raise ValueError("Unexpected file type")
    return mode.st_uid != 0 or bool(mode.st_mode & 0o022)


def read(path: Path) -> str:
    if not stat.S_ISREG(path.lstat().st_mode):
        raise ValueError("Not a regular file")
    with path.open(encoding="utf-8") as file:
        text = file.read(1_048_577)
    if len(text) > 1_048_576:
        raise ValueError("Configuration too large")
    return text


def directives(text: str, name: str) -> list[str]:
    result = []
    for line in text.splitlines():
        parts = line.partition("#")[0].replace("=", " ").split()
        if parts and parts[0].lower() == name.lower():
            result.append(" ".join(parts[1:]))
    return result


def ssh_policy(text: str) -> bool | None:
    """Only interpret a single unambiguous default. Never guess include precedence."""
    if directives(text, "include") or directives(text, "match"):
        return None
    values = directives(text, "permitrootlogin")
    if len(values) == 1 and values[0] in ("yes", "no", "prohibit-password", "forced-commands-only"):
        return values[0] == "yes"
    return None


def count_extra_root(path: Path) -> int:
    count = 0
    for line in read(path).splitlines():
        fields = line.split(":")
        if len(fields) != 7 or not fields[2].isdecimal():
            raise ValueError("Incomplete account record")
        count += int(fields[2]) == 0 and fields[0] != "root"
    return count


def command(*args: str) -> str:
    """Run a fixed status command with a short deadline and controlled environment."""
    result = subprocess.run(
        args,
        timeout=8,
        check=False,
        stdin=subprocess.DEVNULL,
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
        text=True,
        env={"PATH": "/usr/sbin:/usr/bin:/sbin:/bin", "LC_ALL": "C"},
    )  # nosec B603
    if result.returncode != 0:
        raise ValueError("Status unavailable")
    return result.stdout.strip()


def active(unit: str) -> bool:
    state = command("/usr/bin/systemctl", "show", "--property=ActiveState", "--value", unit)
    if state not in ("active", "inactive"):
        raise ValueError("Ambiguous unit state")
    return state == "active"


def ufw() -> bool:
    state = command("/usr/sbin/ufw", "status").splitlines()[0]
    if state not in ("Status: active", "Status: inactive"):
        raise ValueError("Unknown firewall status")
    return state == "Status: active"


def apt_count() -> int:
    import apt  # type: ignore[import-not-found]

    cache = apt.Cache()
    if not any(pkg.candidate for pkg in cache if not pkg.is_installed):
        raise ValueError("Repository indexes unavailable")
    return sum(pkg.is_upgradable for pkg in cache)


def exists_directory(path: Path) -> bool:
    try:
        return stat.S_ISDIR(path.stat().st_mode)
    except FileNotFoundError:
        return False


def measure() -> Facts:
    facts: Facts = {}
    passwd = Path("/etc/passwd")
    checks: dict[str, Any] = {
        "passwd_unsafe": lambda: unsafe(passwd),
        "other_uid_zero": lambda: count_extra_root(passwd),
        "sudoers_unsafe": lambda: unsafe(Path("/etc/sudoers")),
        "cups_active": lambda: active("cups.service"),
        "journald_active": lambda: active("systemd-journald.service"),
        "ufw_active": ufw,
        "apt_upgrades": apt_count,
        "journal_dir": lambda: exists_directory(Path("/var/log/journal")),
    }
    for key, check in checks.items():
        try:
            facts[key] = check()
        except (
            OSError,
            ValueError,
            RuntimeError,
            ImportError,
            SystemError,
            IndexError,
            subprocess.TimeoutExpired,
        ):
            print(f"Unavailable measurement: {key}", file=sys.stderr)
    try:
        config = read(Path("/etc/ssh/sshd_config"))
        facts["sshd_configured"] = True
        policy = ssh_policy(config)
        if policy is not None:
            facts["root_login_yes"] = policy
    except (OSError, ValueError):
        pass
    try:
        days = directives(read(Path("/etc/login.defs")), "PASS_WARN_AGE")
        if len(days) == 1 and days[0].isdecimal() and len(days[0]) <= 6:
            facts["warn_days"] = int(days[0])
    except (OSError, ValueError):
        pass
    try:
        flag = read(Path("/proc/sys/net/ipv4/conf/all/accept_redirects")).strip()
        if flag in ("0", "1"):
            facts["accept_redirects"] = flag == "1"
    except (OSError, ValueError):
        pass
    return facts


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--authorized", required=True, action="store_true")
    parser.add_argument("--scope", required=True)
    parser.add_argument("--asset", required=True)
    parser.add_argument("--kind", choices=["server", "workstation"], default="server")
    parser.add_argument("--out", required=True, type=Path)
    args = parser.parse_args()
    if sys.platform != "linux" or not all(
        re.fullmatch(r"[a-z0-9][a-z0-9_.-]{0,62}", x) for x in (args.scope, args.asset)
    ):
        parser.error("Use Linux and lowercase scope and asset IDs")
    facts = measure()
    snapshot = {
        "scope": args.scope,
        "schema_version": 1,
        "captured_at": datetime.now(UTC).isoformat(),
        "assets": [
            {
                "id": args.asset,
                "platform": "linux",
                "os": "Linux",
                "kind": args.kind,
                "facts": facts,
            }
        ],
    }
    with os.fdopen(os.open(args.out, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w") as out:
        json.dump(snapshot, out, indent=2)


if __name__ == "__main__":
    main()
