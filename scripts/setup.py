"""Install locked dependencies and compile assets. Does not read or print secrets."""

import argparse
import os
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dev", action="store_true")
    parser.add_argument("--postgres", action="store_true")
    args = parser.parse_args()
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    uv = shutil.which("uv")
    if not npm or not uv:
        raise SystemExit("Install Node.js with npm and uv first. See README.md.")
    flags = [] if args.dev else ["--no-dev"]
    if args.postgres:
        flags.extend(["--extra", "postgres"])
    subprocess.run([uv, "sync", "--locked", *flags], cwd=ROOT, check=True)
    for task in (["ci", "--ignore-scripts", "--no-audit"], ["run", "build"]):
        subprocess.run([npm, *task], cwd=ROOT / "frontend", check=True)
    subprocess.run(
        [uv, "run", "--no-sync", "python", "-m", "backend", "validate"], cwd=ROOT, check=True
    )
    print("Ready. Use uv run --no-sync python -m backend key in a private terminal.")
    print("Start with uv run --no-sync python -m backend start and visit http://127.0.0.1:8282")


if __name__ == "__main__":
    main()
