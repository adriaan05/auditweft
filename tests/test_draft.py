"""Exercise the release shell step with a local stand-in for the GitHub CLI."""

import os
import shutil
import subprocess
from pathlib import Path

import pytest
import yaml

WORKFLOW = Path(__file__).resolve().parents[1] / ".github/workflows/draft.yml"


@pytest.mark.parametrize(
    ("tag", "kind"),
    [
        ("v0.1.0", "stable"),
        ("v12.0.10", "stable"),
        ("v0.1.0-alpha.1", "alpha"),
        ("v1.2.3-alpha.12", "alpha"),
        ("v0.1.0-alpha.0", None),
        ("v0.1.0-alpha.01", None),
        ("main", None),
        ("v1.2", None),
        ("v01.2.3", None),
        ("v1.0.0-beta.1", None),
        ("v1.2.3;exit", None),
        ("v1.2.3-alpha.1-test", None),
    ],
)
def test_draft_tag_policy(tag, kind):
    bash = shutil.which("bash")
    if os.name == "nt":
        git_bash = Path(os.environ.get("ProgramFiles", "C:/Program Files")) / "Git/bin/bash.exe"
        bash = str(git_bash) if git_bash.exists() else None
    if not bash:
        pytest.skip("Bash required for the release workflow test")
    job = yaml.safe_load(WORKFLOW.read_text(encoding="utf-8"))["jobs"]["draft"]
    assert job["needs"] == "verify" and job["environment"] == "release"
    script = job["steps"][0]["run"]
    result = subprocess.run(
        [bash, "--noprofile", "--norc", "-s"],
        input="gh() { printf '%s\\n' \"$@\"; }\n" + script,
        text=True,
        env={"TAG": tag, "REPO": "example/test", "PATH": ""},
        capture_output=True,
        timeout=10,
    )
    if kind is None:
        assert result.returncode == 1 and not result.stdout and "Expected" in result.stderr
        return
    assert result.returncode == 0, result.stderr
    expected = ["release", "create", tag, "--repo", "example/test", "--verify-tag", "--draft"]
    expected.append("--generate-notes")
    if kind == "alpha":
        expected.append("--prerelease")
    assert result.stdout.splitlines() == expected
