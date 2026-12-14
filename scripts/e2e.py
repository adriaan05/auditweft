"""Run Playwright against an isolated service with a pre-bound loopback socket."""

import os
import socket
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path

import uvicorn

ROOT = Path(__file__).resolve().parents[1]


def main() -> int:
    sys.path.insert(0, str(ROOT))
    from backend.api import create_app
    from backend.config import local

    if not (ROOT / "frontend/dist/index.html").exists():
        raise RuntimeError("Build frontend first")
    with tempfile.TemporaryDirectory() as folder, socket.socket() as sock:
        home = Path(folder) / "state"
        os.environ["AUDITWEFT_HOME"] = str(home)
        os.environ.pop("AUDITWEFT_DATABASE_URL", None)
        sock.bind(("127.0.0.1", 0))
        url = "http://127.0.0.1:" + str(sock.getsockname()[1])
        env = {**os.environ, "AW_TEST_HOME": str(home), "AW_TEST_URL": url}
        config = uvicorn.Config(create_app(local()), access_log=False, proxy_headers=False)
        server = uvicorn.Server(config)
        thread = threading.Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True)
        thread.start()
        try:
            for _ in range(100):
                if server.started:
                    break
                time.sleep(0.1)
            else:
                raise RuntimeError("Service stopped early")
            return subprocess.call(
                ["node", "node_modules/@playwright/test/cli.js", "test", *sys.argv[1:]],
                cwd=ROOT / "frontend",
                env=env,
            )
        finally:
            server.should_exit = True
            thread.join(timeout=10)


if __name__ == "__main__":
    sys.exit(main())
