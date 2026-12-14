"""CI-only smoke test against the workflow's disposable, loopback database."""

from backend import storage
from backend.contracts import Snapshot
from backend.engine import load_rules
from scripts.lab import snapshots


def main() -> None:
    engine = storage.connect("postgresql+psycopg://postgres@127.0.0.1:5432/auditweft_test")
    with engine.connect() as db:
        with db.begin() as tx:
            key = storage.save(db, Snapshot.model_validate(snapshots()[0]), load_rules())
            if storage.detail(db, key)["summary"]["assets"] != 8:
                raise RuntimeError("Unexpected PostgreSQL round trip")
            tx.rollback()
    engine.dispose()


if __name__ == "__main__":
    main()
