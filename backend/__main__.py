"""CLI for local installation and explicit disclosure of a role key."""

import argparse
import os
from pathlib import Path

import uvicorn

from .config import local


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m backend")
    parser.add_argument("command", choices=["start", "key", "validate"])
    parser.add_argument("--viewer", action="store_true", help="Show the read-only key")
    parser.add_argument("--port", type=int, default=8282)
    args = parser.parse_args()
    if args.command == "validate":
        from .engine import load_rules

        print(f"Validated {len(load_rules())} rules")
        return
    settings = local()
    if args.command == "key":
        print(settings.viewer if args.viewer else settings.admin)
        return
    from .api import create_app

    host = "127.0.0.1"
    if os.environ.get("AUDITWEFT_CONTAINER") == "1":
        if os.name != "posix" or not Path("/app/.auditweft-container").is_file():
            raise RuntimeError("Container mode requires the Docker image")
        # Only inside the image. Compose publishes to host loopback exclusively.
        host = "0.0.0.0"  # nosec B104
    uvicorn.run(
        create_app(settings),
        host=host,
        port=args.port,
        access_log=False,
        proxy_headers=False,
        server_header=False,
        limit_concurrency=24,
        timeout_keep_alive=5,
    )


if __name__ == "__main__":
    main()
