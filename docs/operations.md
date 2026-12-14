# Installation and recovery

## Intended deployment

Use a private account and a trusted local browser. Source installation is the main path. The Python contract supports 3.12–3.14. Prefer 3.13 for the tested path. Install uv and Node with npm from their official distributions. Run [the quick start](../README.md) in the repository root. Do not mix checkouts and data directories between organizations.

For a separate private data location set AUDITWEFT_HOME before both key and start. On POSIX allow only the owner to access the directory. On Windows review inherited ACLs and avoid shared or cloud-synchronized folders. The app does not load .env. Set variables in the process environment. A project change that runs untrusted code could read keys, so keep review and development accounts separate.

The key command initializes keys.json if missing and prints one role key to your terminal. Use a private terminal, avoid screen recording and clear clipboard history after use. Both keys grant read access to every scope. The service logs role, time and target for successful imports, registrations, changes and exports. It does not record an individual person's identity or guarantee tamper resistance. Reload signs out locally. Anyone still holding a key can reuse it.

## Backups and rotation

Stop the process. Back up the entire private data directory to encrypted restricted storage. For PostgreSQL use your approved database backup workflow as well. Test restoration in a fresh directory with the matching source revision and check the catalog and a known snapshot digest. SQLite is plaintext. Do not copy a running database by itself.

For key rotation stop the service, move keys.json into protected offline quarantine outside the state directory and run the key command again. This replaces both roles. Start the server, confirm the prior keys fail, then retire the quarantined copy under your retention policy. Only one server should initialize a directory at a time. No automatic expiry or retention purge. Use separate directories for data with different retention requirements. Review backups and exported reports during disposal.

## Docker Compose alternative

The [integration job](../.github/workflows/checks.yml) builds the Compose image, loads the homepage and checks that an unauthenticated catalog request returns HTTP 401. Use a maintained Docker Engine with Compose v2 and current localhost publishing protections. See [Docker port publishing](https://docs.docker.com/engine/network/port-publishing/). Do not use host networking. Do not attach untrusted containers to the service network.

```sh
docker compose up --build -d
docker compose exec auditweft /app/.venv/bin/python -m backend key
docker compose ps
```

Open [the interface](http://127.0.0.1:8282). The image uses UID 10001, container-only binding, a private named volume, a read-only root filesystem and no Linux capabilities. If the mount is not private or writable by UID 10001, inspect volume ownership before proceeding. Never grant world write access. Stop with `docker compose down`. Retain the volume and avoid the volume removal flag.

## Optional PostgreSQL

Use `python scripts/setup.py --postgres` and the same no-sync launch commands. Supply AUDITWEFT_DATABASE_URL with driver prefix `postgresql+psycopg://` through a protected process environment. Use a dedicated database and role able to create and use only its own schema. Prefer a local socket or a verified TLS connection and PostgreSQL's protected password file. Do not put credentials in the repository, command arguments or screenshots. Changing URLs selects a different database. There is no automatic conversion or upgrade migration. A transaction smoke test is configured for a disposable database in CI. The local verification record covers SQLite.

## Troubleshooting

* Blank root or 404 after checkout usually means missing frontend/dist. Run setup again, then restart the backend to mount the build.
* 401 after copying a key often means the terminal and server used different state paths or stale keys. Check the directory and role without printing keys into shared logs.
* A port conflict can be addressed with `start --port 8283` and the matching loopback URL.
* An invalid rule prevents startup. Run `uv run --no-sync python -m backend.engine` and inspect the failing rule examples before restarting.
* A 409 on lab import means a fixture timestamp already exists. Switch to a fresh state directory for a full classroom reset. Real evidence must never be repurposed as a lab fixture.
