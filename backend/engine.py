"""Closed policy grammar and deterministic evaluation. No database or I/O in scoring."""

import operator
from pathlib import Path
from typing import Any, Literal, Self
from urllib.parse import urlsplit

from pydantic import Field, field_validator, model_validator

from .contracts import (
    Contract,
    Facts,
    Platform,
    Result,
    Scalar,
    Severity,
    Slug,
    Snapshot,
    decode,
    digest,
)

WEIGHTS = {"critical": 10, "high": 6, "medium": 3, "low": 1, "info": 0}
OPS = {"eq": operator.eq, "gte": operator.ge, "lte": operator.le}
ROOT = Path(__file__).resolve().parents[1]
Document = dict[str, Any]


class Condition(Contract):
    fact: Slug
    op: Literal["eq", "gte", "lte"]
    value: Scalar

    @model_validator(mode="after")
    def ordered_integers(self) -> Self:
        if isinstance(self.value, bool) and self.op != "eq":
            raise ValueError("Booleans support equality only")
        return self

    def matches(self, facts: Facts) -> bool:
        actual = facts[self.fact]
        if type(actual) is not type(self.value):
            raise ValueError("Wrong evidence type")
        return OPS[self.op](actual, self.value)


class Case(Contract):
    facts: Facts
    expected: Result


class Rule(Contract):
    id: str = Field(pattern=r"^[A-Z]{2,8}-[0-9]{3}$")
    version: str = Field(pattern=r"^\d+\.\d+\.\d+$", max_length=24)
    platform: Platform
    title: str = Field(min_length=5, max_length=95)
    description: str = Field(min_length=10, max_length=400)
    category: str = Field(min_length=2, max_length=40)
    severity: Severity
    check: Condition
    when: Condition | None = None
    explanation: str = Field(min_length=10, max_length=600)
    impact: str = Field(min_length=10, max_length=400)
    recommendation: str = Field(min_length=10, max_length=600)
    references: list[str] = Field(min_length=1, max_length=5)
    mappings: list[str] = Field(default_factory=list, max_length=5)
    tests: list[Case] = Field(min_length=3, max_length=15)

    @field_validator("references")
    @classmethod
    def links(cls, urls: list[str]) -> list[str]:
        for url in urls:
            parts = urlsplit(url)
            if parts.scheme != "https" or not parts.hostname or parts.username or len(url) > 300:
                raise ValueError("Use direct HTTPS references")
        return urls

    @property
    def inputs(self) -> dict[str, type]:
        conditions = [self.check] + ([self.when] if self.when else [])
        return {c.fact: type(c.value) for c in conditions}

    def evaluate(self, facts: Facts) -> Result:
        """Test applicability first. Absence never implies zero or false."""
        if self.when:
            if self.when.fact not in facts:
                return "unknown"
            if not self.when.matches(facts):
                return "na"
        if self.check.fact not in facts:
            return "unknown"
        return "pass" if self.check.matches(facts) else "fail"

    def verify(self) -> None:
        required = {"pass", "fail", "unknown"}
        if self.when:
            required.add("na")
            if self.when.fact == self.check.fact:
                raise ValueError("Applicability needs a separate field")
        if not required.issubset({case.expected for case in self.tests}):
            raise ValueError(f"{self.id} needs more example cases")
        for case in self.tests:
            validate_facts(case.facts, self.inputs)
            if self.evaluate(case.facts) != case.expected:
                raise ValueError(f"{self.id} failed a rule case")


def validate_facts(facts: Facts, allowed: dict[str, type]) -> None:
    for key, value in facts.items():
        if type(value) is not allowed.get(key):
            raise ValueError("Unknown observation or unexpected value type")


def load_rules(folder: Path = ROOT / "rules") -> list[Rule]:
    """Load operator-controlled packs and fail closed on conflicts or bad examples."""
    rules: list[Rule] = []
    ids: set[str] = set()
    types: dict[tuple[str, str], type] = {}
    for path in sorted(folder.rglob("*.json")):
        pack = decode(path.read_bytes())
        if set(pack) != {"rules"} or not isinstance(pack["rules"], list):
            raise ValueError(f"Bad rule pack {path.name}")
        for item in pack["rules"]:
            rule = Rule.model_validate(item)
            rule.verify()
            if rule.id in ids:
                raise ValueError(f"Duplicate rule {rule.id}")
            for name, kind in rule.inputs.items():
                if types.setdefault((rule.platform, name), kind) != kind:
                    raise ValueError("Inconsistent fact types")
            ids.add(rule.id)
            rules.append(rule)
    if not rules or len(rules) > 200:
        raise ValueError("Expected 1 to 200 rules")
    return rules


def assess(snapshot: Snapshot, rules: list[Rule]) -> Document:
    """Freeze the rulebook and score so later pack edits cannot rewrite history."""
    book = {}
    for rule in rules:
        definition = rule.model_dump(exclude={"tests"})
        book[rule.id] = {**definition, "digest": digest(definition)}
    results = []
    passed = possible = evaluated = applicable = 0
    counts = dict.fromkeys(WEIGHTS, 0)
    for asset in snapshot.assets:
        subset = [r for r in rules if r.platform == asset.platform]
        allowed = {k: v for r in subset for k, v in r.inputs.items()}
        if not subset:
            raise ValueError("No rules for platform")
        validate_facts(asset.facts, allowed)
        for rule in subset:
            result = rule.evaluate(asset.facts)
            results.append({"asset": asset.id, "rule": rule.id, "result": result})
            if result != "na":
                applicable += 1
            if result in {"pass", "fail"}:
                evaluated += 1
                possible += WEIGHTS[rule.severity]
                if result == "pass":
                    passed += WEIGHTS[rule.severity]
                else:
                    counts[rule.severity] += 1
    return {
        "snapshot": snapshot.model_dump(),
        "book": book,
        "results": results,
        "summary": {
            "score": round(100 * passed / possible) if possible else None,
            "passed_weight": passed,
            "possible_weight": possible,
            "evaluated": evaluated,
            "applicable": applicable,
            "counts": counts,
            "assets": len(snapshot.assets),
        },
    }


def compare(before: Document, after: Document) -> Document:
    """Compare two snapshots. A missing measurement cannot establish remediation."""
    a, b = before["snapshot"], after["snapshot"]
    if (a["scope"], a["lab"]) != (b["scope"], b["lab"]) or a["captured_at"] >= b["captured_at"]:
        raise ValueError("Select an earlier audit from the same workspace")

    def index(doc: Document) -> dict[tuple[str, str], str]:
        return {(row["asset"], row["rule"]): row["result"] for row in doc["results"]}

    old, new = index(before), index(after)
    changes = []
    for asset, key in sorted(old.keys() | new.keys()):
        left, right = old.get((asset, key)), new.get((asset, key))
        if left and right and before["book"][key]["digest"] != after["book"][key]["digest"]:
            kind = "rule_changed"
        elif left == "fail" and right == "pass":
            kind = "resolved"
        elif left == "fail" and right == "fail":
            kind = "persistent"
        elif right == "fail":
            kind = "regression" if left == "pass" else "new"
        elif left == right:
            continue
        else:
            kind = "coverage_changed"
        changes.append({"asset": asset, "rule": key, "type": kind, "before": left, "after": right})
    facts = []
    for name in sorted({s["id"] for s in a["assets"] + b["assets"]}):
        rows: list[Document] = [
            next((s for s in doc["assets"] if s["id"] == name), {}) for doc in (a, b)
        ]
        x, y = [
            {
                **{k: v for k, v in row.items() if k not in ("id", "facts")},
                **{"facts." + k: v for k, v in row.get("facts", {}).items()},
            }
            for row in rows
        ]
        for field in sorted(x.keys() | y.keys()):
            if x.get(field) != y.get(field) or type(x.get(field)) is not type(y.get(field)):
                facts.append(
                    {"asset": name, "field": field, "before": x.get(field), "after": y.get(field)}
                )
    return {
        "changes": changes,
        "facts": facts,
        "before": before["summary"],
        "after": after["summary"],
    }


if __name__ == "__main__":
    pack = load_rules()
    print(f"{len(pack)} rules, {sum(len(r.tests) for r in pack)} cases passed")
