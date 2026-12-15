"""Verify repository-relative links, workflow YAML, pinned actions and lab assets."""

import re
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    files = [*ROOT.glob("*.md"), *(ROOT / "docs").rglob("*.md"), *(ROOT / ".github").rglob("*.md")]
    for path in files:
        source = path.read_text(encoding="utf-8")
        for target in re.findall(r"\]\(([^ )]+)", source):
            if target.startswith(("https://", "http://", "#")):
                continue
            linked = (path.parent / target.split("#")[0]).resolve()
            if not linked.is_relative_to(ROOT) or not linked.exists():
                raise ValueError(f"{path.name} broken link {target}")
    for path in [
        *(ROOT / ".github").rglob("*.yml"),
        ROOT / "docker-compose.yml",
        ROOT / "CITATION.cff",
    ]:
        source = path.read_text(encoding="utf-8")
        if not isinstance(yaml.safe_load(source), dict):
            raise ValueError(f"Expected YAML object in {path.name}")
        for ref in re.findall(r"uses:\s+([^\s]+)", source):
            if not ref.startswith("./") and not re.fullmatch(r"[\w./-]+@[0-9a-f]{40}", ref):
                raise ValueError(f"Pin {ref} to a commit")
    for image in ("overview", "overview-es", "finding", "compare", "mobile"):
        if not (ROOT / "docs/images" / f"{image}.png").read_bytes().startswith(b"\x89PNG"):
            raise ValueError("Invalid screenshot")
    print(f"Checked {len(files)} Markdown files, YAML and screenshots")


if __name__ == "__main__":
    main()
