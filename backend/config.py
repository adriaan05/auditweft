"""Configuration and local role credentials. Keys are never stored in the database."""

import json
import os
import secrets
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True, repr=False)
class Settings:
    url: str
    admin: str
    viewer: str

    def __post_init__(self) -> None:
        if self.admin == self.viewer or any(
            len(k) < 40 or not k.isascii() for k in (self.admin, self.viewer)
        ):
            raise ValueError("Create distinct role keys with the local CLI")
        if not self.url.startswith(("sqlite:///", "postgresql+psycopg://")):
            raise ValueError("Unsupported database URL")


def local() -> Settings:
    """Initialize a user-private directory. Directory ACLs are inherited on Windows."""
    root = Path(os.environ.get("AUDITWEFT_HOME", ".auditweft")).resolve()
    root.mkdir(mode=0o700, parents=True, exist_ok=True)
    if os.name != "nt" and root.stat().st_mode & 0o077:
        raise PermissionError("Data directory must be private (chmod 700)")
    path = root / "keys.json"
    if path.is_symlink() or (os.name != "nt" and path.exists() and path.stat().st_mode & 0o077):
        raise PermissionError("Use a private, regular keys.json file")
    if not path.exists():
        with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as stream:
            json.dump({role: secrets.token_urlsafe(32) for role in ("admin", "viewer")}, stream)
    keys = json.loads(path.read_text(encoding="utf-8"))
    url = os.environ.get(
        "AUDITWEFT_DATABASE_URL", "sqlite:///" + (root / "review.sqlite3").as_posix()
    )
    return Settings(url, keys["admin"], keys["viewer"])
