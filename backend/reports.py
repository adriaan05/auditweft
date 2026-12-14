"""Produce all eight report variants from a single presentation model."""

import csv
import json
from html import escape
from io import BytesIO, StringIO
from typing import Any, Literal

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import KeepTogether, Paragraph, SimpleDocTemplate, Spacer

from .engine import WEIGHTS, Document

Format = Literal["json", "html", "pdf", "csv"]
Audience = Literal["technical", "executive"]
MIME = {
    "json": "application/json",
    "html": "text/html",
    "pdf": "application/pdf",
    "csv": "text/csv",
}
NOTICE = "Configuration indicators only. Missing observations are excluded from the score. No certification or proof of compromise."


def project(doc: Document, audience: Audience) -> Document:
    """Executive projection deliberately excludes asset identifiers and raw evidence."""
    snap = doc["snapshot"]
    assets = {a["id"]: a for a in snap["assets"]}
    items = []
    grouped: dict[str, Document] = {}
    for control in doc["results"]:
        rule = doc["book"][control["rule"]]
        base = {k: rule[k] for k in ("id", "title", "severity", "impact", "recommendation")}
        if audience == "executive":
            if control["result"] == "fail":
                item = grouped.setdefault(rule["id"], {**base, "affected": 0, "workflow": {}})
                item["affected"] += 1
                status = control["status"]
                item["workflow"][status] = item["workflow"].get(status, 0) + 1
        else:
            facts = assets[control["asset"]]["facts"]
            keys = [rule["check"]["fact"]] + ([rule["when"]["fact"]] if rule["when"] else [])
            items.append({**rule, **control, "observed": {k: facts.get(k) for k in keys}})
    if audience == "executive":
        items = list(grouped.values())
    items.sort(key=lambda i: (i.get("result", "fail") != "fail", -WEIGHTS[i["severity"]], i["id"]))
    return {
        "audience": audience,
        "audit": doc["id"],
        "scope": snap["scope"],
        "lab": snap["lab"],
        "captured_at": snap["captured_at"],
        "summary": doc["summary"],
        "notice": NOTICE,
        "items": items,
        **({"snapshot_sha256": doc["digest"]} if audience == "technical" else {}),
    }


def display(value: Any) -> str:
    if isinstance(value, str):
        return value
    return json.dumps(value, ensure_ascii=False)


def as_csv(report: Document) -> bytes:
    stream = StringIO(newline="")
    summary = {k: v for k, v in report.items() if k not in ("items", "summary")}
    summary.update(report["summary"])
    rows = report["items"] or [{}]
    keys = list(dict.fromkeys([*summary, *(k for row in rows for k in row)]))
    writer = csv.writer(stream, quoting=csv.QUOTE_ALL)
    writer.writerow(keys)
    for row in rows:
        values = {**summary, **row}
        cells = [display(values.get(k, "")) for k in keys]
        writer.writerow(
            [
                "'" + s
                if s.lstrip().startswith(("=", "+", "-", "@")) or s.startswith(("\t", "\r", "\n"))
                else s
                for s in cells
            ]
        )
    return stream.getvalue().encode("utf-8-sig")


def condition(value: Document) -> str:
    op = {"eq": "=", "lte": "<=", "gte": ">="}[value["op"]]
    return f"{value['fact']} {op} {display(value['value'])}"


def sections(r: Document) -> list[tuple[str, list[str]]]:
    s = r["summary"]
    score = s["score"] if s["score"] is not None else "Unscored"
    title = f"{r['scope']}   /   {r['audience'].title()} review"
    lines = [
        f"Audit {r['audit']}   |   {r['captured_at']}   |   {s['assets']} assets",
        f"Score {score}   |   Passed weight {s['passed_weight']} of {s['possible_weight']}   |   Evaluated {s['evaluated']} of {s['applicable']} applicable or unknown",
        "     ".join(f"{n} {key}" for key, n in s["counts"].items()),
        NOTICE,
    ]
    if "snapshot_sha256" in r:
        lines.append("Snapshot SHA-256   " + r["snapshot_sha256"])
    if not r["items"]:
        lines.append("No observed failures. Check coverage before drawing conclusions.")
    blocks = [(title, lines)]
    for item in r["items"]:
        label = f"{item['severity'].upper()}    /    {item['id']}    {item['title']}"
        if item.get("result", "fail") != "fail":
            label = f"{item['result'].upper()}    /    {item['id']}    {item['description']}"
        if "affected" in item:
            workflow = "   /   ".join(
                f"{n} {status.replace('_', ' ')}" for status, n in item["workflow"].items()
            )
            details = [f"Affected assets   {item['affected']}   |   {workflow}"]
        else:
            details = [
                f"{item['asset']}   /   {item['result'].upper()}   /   v{item['version']}   {item.get('status', '')}",
                item["description"],
                "Observed   "
                + ", ".join(
                    f"{key} = {display(val) if val is not None else 'missing'}"
                    for key, val in item["observed"].items()
                ),
                "Expected   " + condition(item["check"]),
                item["explanation"],
            ]
            if item["when"]:
                details.append("Applies when   " + condition(item["when"]))
        details.extend(["Impact   " + item["impact"], "Action   " + item["recommendation"]])
        details.extend(item.get("mappings", []) + item.get("references", []))
        blocks.append((label, details))
    return blocks


def printable(report: Document, fmt: Format) -> bytes:
    banner = "AUDITWEFT    /    " + ("SYNTHETIC LAB" if report["lab"] else "PRIVATE REVIEW")
    blocks = sections(report)
    if fmt == "html":
        body = "".join(
            "<section><h2>"
            + escape(title)
            + "</h2>"
            + "".join("<p>" + escape(line) + "</p>" for line in lines)
            + "</section>"
            for title, lines in blocks
        )
        return (
            "<!doctype html><html lang=en><meta charset=utf-8><title>Auditweft report</title>"
            "<style>body{max-width:52rem;margin:4% auto;font:16px/1.5 system-ui;color:#17233b;padding:1rem;overflow-wrap:anywhere}h1{font-size:1rem;letter-spacing:.1em;color:#007364}h2{font-size:1.2rem}section{border-top:2px solid #b1dbd6;break-inside:avoid;padding:1rem 0}p{margin:.5rem 0}</style>"
            f"<h1>{banner}</h1>{body}</html>"
        ).encode()
    stream = BytesIO()
    pdf = SimpleDocTemplate(
        stream,
        pagesize=A4,
        leftMargin=42,
        rightMargin=42,
        topMargin=66,
        bottomMargin=48,
        title="Auditweft review",
        author="Auditweft",
    )
    heading = ParagraphStyle(
        "heading",
        fontName="Helvetica-Bold",
        fontSize=13,
        leading=17,
        spaceAfter=7,
        textColor=colors.HexColor("#096958"),
    )
    body = ParagraphStyle(
        "body",
        fontName="Helvetica",
        fontSize=10,
        leading=13,
        spaceAfter=5,
        textColor=colors.HexColor("#1c3046"),
    )
    story = []
    for title, lines in blocks:
        story.append(
            KeepTogether(
                [
                    Paragraph(escape(title), heading),
                    *[Paragraph(escape(line), body) for line in lines],
                    Spacer(1, 18),
                ]
            )
        )

    def decorate(canvas: Any, doc: Any) -> None:
        canvas.setFillColor(colors.HexColor("#172944"))
        canvas.setFont("Helvetica-Bold", 10)
        canvas.drawString(42, 802, banner)
        canvas.drawRightString(552, 802, f"REVIEW   /   {doc.page}")
        canvas.setStrokeColor(colors.HexColor("#3fc9ac"))
        canvas.line(42, 790, 552, 790)

    pdf.build(story, onFirstPage=decorate, onLaterPages=decorate)
    return stream.getvalue()


def render(doc: Document, audience: Audience, fmt: Format) -> bytes:
    report = project(doc, audience)
    if fmt == "json":
        return json.dumps(report, indent=2).encode()
    if fmt == "csv":
        return as_csv(report)
    return printable(report, fmt)
