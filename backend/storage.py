"""Transactional store. Snapshots are append-only and workflow revisions are unique."""

from datetime import UTC, datetime

import sqlalchemy as sa
from sqlalchemy.engine import Connection, Engine

from .contracts import Asset, Snapshot, Triage, digest
from .engine import Document, Rule, assess

meta = sa.MetaData()
audits = sa.Table(
    "audits",
    meta,
    sa.Column("id", sa.Integer, primary_key=True),
    sa.Column("scope", sa.String(63), nullable=False),
    sa.Column("lab", sa.Boolean, nullable=False),
    sa.Column("captured_at", sa.String(40), nullable=False),
    sa.Column("digest", sa.String(64), nullable=False, unique=True),
    sa.Column("summary", sa.JSON, nullable=False),
    sa.Column("document", sa.JSON, nullable=False),
    sa.UniqueConstraint("scope", "lab", "captured_at"),
)
inventory = sa.Table(
    "inventory",
    meta,
    sa.Column("scope", sa.String(63), primary_key=True),
    sa.Column("asset", sa.String(63), primary_key=True),
    sa.Column("profile", sa.JSON, nullable=False),
)
history = sa.Table(
    "history",
    meta,
    sa.Column("audit", sa.Integer, sa.ForeignKey("audits.id"), primary_key=True),
    sa.Column("asset", sa.String(63), primary_key=True),
    sa.Column("rule", sa.String(30), primary_key=True),
    sa.Column("revision", sa.Integer, primary_key=True),
    sa.Column("status", sa.String(20), nullable=False),
    sa.Column("at", sa.String(40), nullable=False),
)
activity = sa.Table(
    "activity",
    meta,
    sa.Column("id", sa.Integer, primary_key=True),
    sa.Column("at", sa.String(40), nullable=False),
    sa.Column("role", sa.String(20), nullable=False),
    sa.Column("action", sa.String(40), nullable=False),
    sa.Column("target", sa.String(140), nullable=False),
)


def connect(url: str) -> Engine:
    engine = sa.create_engine(url, hide_parameters=True)
    meta.create_all(engine)
    return engine


def record(db: Connection, action: str, target: str, role: str = "admin") -> None:
    db.execute(
        activity.insert().values(
            at=datetime.now(UTC).isoformat(), role=role, action=action, target=target
        )
    )


def save(db: Connection, s: Snapshot, rules: list[Rule]) -> int:
    doc = assess(s, rules)
    result = db.execute(
        audits.insert().values(
            scope=s.scope,
            lab=s.lab,
            captured_at=s.captured_at,
            digest=digest(doc["snapshot"]),
            summary=doc["summary"],
            document=doc,
        )
    )
    primary = result.inserted_primary_key
    if primary is None:
        raise RuntimeError("Missing audit identifier")
    key = int(primary[0])
    record(db, "import", str(key))
    return key


def register(db: Connection, scope: str, asset: Asset) -> None:
    db.execute(inventory.insert().values(scope=scope, asset=asset.id, profile=asset.model_dump()))
    record(db, "register", scope + "/" + asset.id)


def catalog(db: Connection) -> Document:
    columns = [col for col in audits.c if col.name != "document"]
    rows = db.execute(
        sa.select(*columns).order_by(audits.c.captured_at.desc(), audits.c.id.desc())
    ).mappings()
    profiles = db.execute(sa.select(inventory)).mappings()
    return {"audits": [dict(x) for x in rows], "inventory": [dict(x) for x in profiles]}


def detail(db: Connection, key: int) -> Document:
    row = db.execute(
        sa.select(audits.c.digest, audits.c.document).where(audits.c.id == key)
    ).first()
    if row is None:
        raise LookupError
    doc: Document = row.document
    entries = db.execute(
        sa.select(history).where(history.c.audit == key).order_by(history.c.revision)
    ).mappings()
    grouped: dict[tuple[str, str], list[Document]] = {}
    for entry in entries:
        grouped.setdefault((entry["asset"], entry["rule"]), []).append(dict(entry))
    for control in doc["results"]:
        if control["result"] == "fail":
            events = grouped.get((control["asset"], control["rule"]), [])
            control.update(
                status=events[-1]["status"] if events else "open",
                history=events,
                revision=len(events),
            )
    return {"id": key, "digest": row.digest, **doc}


def triage(db: Connection, key: int, asset: str, rule: str, change: Triage) -> None:
    doc = detail(db, key)
    current = next(
        (
            x
            for x in doc["results"]
            if x["asset"] == asset and x["rule"] == rule and x["result"] == "fail"
        ),
        None,
    )
    if not current:
        raise LookupError
    if current["revision"] != change.revision or current["status"] == change.status:
        raise Conflict
    db.execute(
        history.insert().values(
            audit=key,
            asset=asset,
            rule=rule,
            at=datetime.now(UTC).isoformat(),
            status=change.status,
            revision=change.revision + 1,
        )
    )
    record(db, "triage." + change.status, f"{key}/{asset}/{rule}")


class Conflict(Exception):
    """Stale write or duplicate revision."""
