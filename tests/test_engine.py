import json
from copy import deepcopy

import pytest

from backend.contracts import Snapshot, decode, digest
from backend.engine import ROOT, Rule, assess, compare, load_rules

PACK = load_rules()
EXAMPLE = decode((ROOT / "examples/directory.json").read_bytes())


def review(day=1, **facts):
    source = deepcopy(EXAMPLE)
    source["captured_at"] = f"2026-01-{day:02d}T00:00:00Z"
    source["assets"][0]["facts"] = facts
    return assess(Snapshot.model_validate(source), PACK)


@pytest.mark.parametrize("rule", PACK, ids=lambda r: r.id)
def test_rule_pack(rule):
    rule.verify()
    assert rule.evaluate({}) == "unknown"
    for case in rule.tests:
        assert rule.evaluate(case.facts) == case.expected


def test_score_is_weighted_and_excludes_gaps():
    summary = review(min_length=10, history_count=10, no_timestamp=1)["summary"]
    assert summary["score"] == 33
    assert summary["evaluated"] == 3
    assert summary["counts"]["info"] == 1
    assert review(no_timestamp=1)["summary"]["score"] is None
    assert review()["summary"]["score"] is None


@pytest.mark.parametrize(
    ("left", "right", "expected"),
    [
        (8, 14, "resolved"),
        (9, 8, "persistent"),
        (14, 9, "regression"),
        (None, 9, "new"),
        (8, None, "coverage_changed"),
        (14, None, "coverage_changed"),
    ],
)
def test_transition(left, right, expected):
    a = review(1, **({"min_length": left} if left else {}))
    b = review(2, **({"min_length": right} if right else {}))
    diff = compare(a, b)
    assert [d["type"] for d in diff["changes"]] == [expected]
    assert diff["facts"][0]["before"] == left


def test_rule_drift_and_scope():
    a, b = review(1, min_length=8), review(2, min_length=16)
    b["book"]["AD-001"]["digest"] = "changed"
    assert compare(a, b)["changes"][0]["type"] == "rule_changed"
    with pytest.raises(ValueError):
        compare(b, a)
    b["snapshot"]["lab"] = False
    with pytest.raises(ValueError):
        compare(a, b)


@pytest.mark.parametrize(
    "data", [b"[]", b'{"a":{"x":2,"x":1}}', b"[NaN]", b"{}{}", b"\xff", b"[" * 2000, b" " * 1048577]
)
def test_decoder_rejects_bad_documents(data):
    with pytest.raises(ValueError):
        decode(data)


@pytest.mark.parametrize(
    "facts",
    [
        {"extra": 1},
        {"min_length": True},
        {"min_length": -1},
        {"min_length": "1"},
        {"reversible_storage": 0},
        {"min_length": 1.5},
    ],
)
def test_no_coercion(facts):
    with pytest.raises(ValueError):
        review(**facts)


def test_examples_are_reproducible():
    snapshot = Snapshot.model_validate(EXAMPLE)
    assert digest(snapshot.model_dump()) == digest(
        Snapshot.model_validate_json(snapshot.model_dump_json()).model_dump()
    )
    assert assess(snapshot, PACK)["summary"]["counts"]["high"] == 2


def test_packs_are_closed_and_extensible(tmp_path):
    rule = PACK[0].model_dump()
    path = tmp_path / "test.json"
    rule["id"] = "CUSTOM-001"
    path.write_text(json.dumps({"rules": [rule]}))
    assert load_rules(tmp_path)[0].id == "CUSTOM-001"
    path.write_text(json.dumps({"rules": [rule, rule]}))
    with pytest.raises(ValueError, match="Duplicate"):
        load_rules(tmp_path)
    for invalid in [
        {"tests": []},
        {"references": ["javascript:void(0)"]},
        {"check": {"fact": "x", "op": "eval", "value": 2}},
    ]:
        with pytest.raises(ValueError):
            Rule.model_validate({**rule, **invalid}).verify()


def test_documented_extension_without_core_edits(tmp_path):
    text = (ROOT / "docs/rules.md").read_text(encoding="utf-8")
    example = text.split("```json\n", 1)[1].split("```", 1)[0]
    (tmp_path / "local.json").write_text(example, encoding="utf-8")
    extension = load_rules(tmp_path)
    assert extension[0].id == "LOCAL-001"
    data = assess(Snapshot.model_validate(EXAMPLE), PACK + extension)
    assert data["results"][-1]["result"] == "fail"


def test_readme_example_and_official_lab_counts():
    doc = assess(Snapshot.model_validate(EXAMPLE), PACK)
    high = {
        x["rule"]
        for x in doc["results"]
        if x["result"] == "fail" and doc["book"][x["rule"]]["severity"] == "high"
    }
    assert high == {"AD-001", "AD-005"}
    harbor = assess(
        Snapshot.model_validate(decode((ROOT / "examples/lab/08.json").read_bytes())), PACK
    )
    assert harbor["summary"]["score"] == 84 and harbor["summary"]["evaluated"] == 81
    assert {x["asset"] for x in harbor["results"] if x["result"] == "unknown"} == {"edge-01"}


def test_wide_json_objects_are_rejected_before_model_validation():
    with pytest.raises(ValueError, match="Too many keys"):
        decode(json.dumps({str(i): i for i in range(129)}).encode())
