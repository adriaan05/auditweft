# Contribute to Auditweft

Start with the [synthetic lab](README.md#try-the-lab). Pick one change from the [roadmap](ROADMAP.md). Use a personal branch and a disposable data directory. Keep real organization information out of source, tests, screenshots and review messages. Follow the [conduct policy](CODE_OF_CONDUCT.md).

## Local review commands

```sh
python scripts/setup.py --dev --postgres
uv run --no-sync ruff check backend collectors tests scripts
uv run --no-sync ruff format --check backend collectors tests scripts
uv run --no-sync mypy backend collectors scripts
uv run --no-sync bandit -q -r backend collectors
uv run --no-sync python -m backend.engine
uv run --no-sync python -m pytest -q --cov=backend --cov-fail-under=85
uv run --no-sync python scripts/check_docs.py
npm --prefix frontend run check
npm --prefix frontend test
npm --prefix frontend run build
```

Install Playwright Chromium once with `npx --no-install playwright install chromium` from frontend/, or set AW_BROWSER to chrome for a compatible installed Google Chrome. On Linux also install Playwright's system dependencies. From the root run `uv run --no-sync python scripts/e2e.py`. The harness uses a private temporary SQLite file, its own keys and an ephemeral local port. Set AW_SCREENSHOTS to 1 only when intentionally regenerating lab screenshots. PowerShell contract tests require pwsh. Inspect skips and document the missing runtime.

Use Ruff for Python formatting and `npx --no-install prettier --write src e2e` in frontend/ for TypeScript. Rebuild the static client after source changes. The UI is served by FastAPI. No external development proxy is required.

## Proposing a change

* Describe a user-visible problem and acceptance case. For bugs, demonstrate the failing behavior safely before the fix. For a rule, include the primary reference, review budget rationale, evidence source and examples at both sides of the threshold.
* Keep rule semantics separate from UI styling. Include an accessibility check for interactions. Explain any dependency or schema change, compatibility effect and rollback. Avoid unrelated formatting changes.
* Update documentation and CHANGELOG.md for observable changes. Record executed checks with their environment. Never manufacture a test outcome.
* Open a focused pull request when authorized. A reviewer verifies the reproduction, failure modes, permissions, test evidence and clarity. Authors resolve comments and rerun checks. Sensitive changes need a second independent review before release.

Suggested first tasks include testing a previously ambiguous SSH directive, improving the missing-evidence filter hint and validating an authoritative reference against the exact supported OS. Review [rules](docs/rules.md), [adapters](docs/plugins.md) and [security reporting](SECURITY.md) before starting. Contributions must be original or compatible with the MIT license. Keep third-party notices.
