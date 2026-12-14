"""Strict interchange types shared by CLI validation and HTTP imports."""

import json
from datetime import UTC, datetime, timedelta
from hashlib import sha256
from ipaddress import ip_address
from typing import Annotated, Any, Literal, Self

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

MAX_BYTES = 1_048_576
Platform = Literal["ad", "windows", "linux"]
Severity = Literal["critical", "high", "medium", "low", "info"]
Result = Literal["pass", "fail", "unknown", "na"]
Status = Literal["open", "planned", "in_progress", "accepted", "retest"]
Slug = Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9_.-]{0,62}$")]
Label = Annotated[str, Field(pattern=r"^[A-Za-z0-9À-ÖØ-öø-ÿ][A-Za-z0-9À-ÖØ-öø-ÿ _./()+-]{0,79}$")]
Scalar = bool | Annotated[int, Field(ge=0, le=2_147_483_647)]
Facts = Annotated[dict[Slug, Scalar], Field(max_length=128)]


class Contract(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, allow_inf_nan=False)


class Asset(Contract):
    id: Slug
    platform: Platform
    kind: Literal["directory", "server", "workstation"]
    os: Label
    department: Label = "Unassigned"
    criticality: Literal["standard", "important", "essential"] = "standard"
    ip: str | None = None
    services: list[Label] = Field(default_factory=list, max_length=24)

    @field_validator("ip")
    @classmethod
    def validate_ip(cls, value: str | None) -> str | None:
        if value is not None:
            if "%" in value or len(value) > 45:
                raise ValueError("Invalid address")
            return str(ip_address(value))
        return value

    @model_validator(mode="after")
    def check_kind(self) -> Self:
        if (self.kind == "directory") != (self.platform == "ad"):
            raise ValueError("Directory assets require platform ad and vice versa")
        return self


class Evidence(Asset):
    facts: Facts


class Snapshot(Contract):
    schema_version: Literal[1]
    scope: Slug
    lab: bool = False
    captured_at: str
    assets: list[Evidence] = Field(min_length=1, max_length=100)

    @field_validator("schema_version", mode="before")
    @classmethod
    def version(cls, value: Any) -> Any:
        if type(value) is not int:
            raise ValueError("Expected integer schema version")
        return value

    @field_validator("captured_at")
    @classmethod
    def timestamp(cls, value: str) -> str:
        if len(value) > 40 or "T" not in value:
            raise ValueError("ISO timestamp required")
        try:
            when = datetime.fromisoformat(value)
            if when.tzinfo is None:
                raise ValueError("UTC offset required")
            when = when.astimezone(UTC)
        except OverflowError as exc:
            raise ValueError("Invalid timestamp") from exc
        if when > datetime.now(UTC) + timedelta(minutes=5) or when.year < 1970:
            raise ValueError("Timestamp out of range")
        return when.isoformat(timespec="microseconds")

    @model_validator(mode="after")
    def unique_assets(self) -> Self:
        if len({a.id for a in self.assets}) != len(self.assets):
            raise ValueError("Duplicate asset ID")
        self.assets.sort(key=lambda a: a.id)
        return self


class Triage(Contract):
    status: Status
    revision: int = Field(ge=0, le=1_000_000)


def _unique(items: list[tuple[str, Any]]) -> dict[str, Any]:
    if len(items) > 128:
        raise ValueError("Too many keys")
    obj = dict(items)
    if len(obj) != len(items):
        raise ValueError("Duplicate JSON key")
    return obj


def _invalid_constant(_: str) -> None:
    raise ValueError("Invalid JSON number")


def decode(data: bytes) -> dict[str, Any]:
    """Accept one UTF-8 object. Reject ambiguous input even in nested objects."""
    if len(data) > MAX_BYTES:
        raise ValueError("Oversized document")
    try:
        value = json.loads(
            data.decode("utf-8-sig"), object_pairs_hook=_unique, parse_constant=_invalid_constant
        )
    except RecursionError as exc:
        raise ValueError("Too many levels") from exc
    if not isinstance(value, dict):
        raise ValueError("Expected object")
    return value


def digest(value: Any) -> str:
    canonical = json.dumps(value, sort_keys=True, separators=(",", ":"), allow_nan=False)
    return sha256(canonical.encode()).hexdigest()
