<img src="frontend/public/mark.svg" width="56" alt="Auditweft symbol">

# Auditweft

**Did the configuration improve, or did we stop measuring it?**

Auditweft turns authorized Active Directory, Windows and Linux snapshots into local, explainable security reviews. See the value behind a finding, check the exact rule that ran and compare it with a later measurement. A missing observation cannot close a finding.

[Español](README.es.md) · [Try the lab](#try-the-lab) · [Evidence contract](docs/evidence.md) · [Write a rule](docs/rules.md) · [Verification record](DEVELOPMENT_STATUS.md)

**Unreleased development build.** Designed for a trusted workstation. Use synthetic data first. Independent security assessment, real-environment collector validation and the full deployment matrix are still outstanding. No production assurance or compliance certification.

![Running dashboard showing eight fictional assets, eight audits and the visible Synthetic lab label](docs/images/overview.png)

## Who it helps

An administrator can retain configuration evidence without giving a web app domain credentials. A reviewer can distinguish a regression from a rule change. An instructor can teach the same workflow with a repeatable dataset. For continuous monitoring, broad endpoint checks or large vulnerability pipelines, see the [comparison with other projects](docs/research.md).

* 31 declarative controls in three JSON packs. Every rule carries examples that run during validation.
* Four results per control. Pass and fail are measured. Unknown needs evidence. Not applicable requires an explicit predicate.
* Search and filter by control, scope of work, risk, remediation status or asset. Inspect rule text, observed values and recommendations.
* Separate registration of unaudited assets. Snapshot-specific triage with revision checks and event history.
* Technical and executive PDF, CSV, JSON and standalone HTML exports. Executive reports omit asset IDs and raw measurements, but retain the scope name.
* Offline operation after installation. No analytics, cloud account, agent or commercial AI service.

## Quick start

From an extracted source tree, use Python 3.13, [uv](https://docs.astral.sh/uv/getting-started/installation/) and [Node.js](https://nodejs.org/) 24 LTS or 26 with npm. Internet access is needed for the initial dependency download. Use 64-bit PowerShell on Windows or a local shell on Linux. On systems with only `python3`, use that command for the first line.

```sh
python scripts/setup.py
uv run --no-sync python -m backend key
uv run --no-sync python -m backend start
```

The first command installs the locked dependencies and builds the UI. The second explicitly prints your private administrator key. Copy it in a private terminal, keep it out of logs, and open [127.0.0.1:8282](http://127.0.0.1:8282) after starting the service. Stop with Ctrl+C. Repeat only the last command to restart. The browser keeps the key in memory until reload. Use `key --viewer` for a role that can read **and export all** evidence but cannot modify it.

The default data directory is `.auditweft` under the working directory. Before importing sensitive records choose a private, non-synced location via `AUDITWEFT_HOME`. See [storage, rotation, Compose and PostgreSQL](docs/operations.md). Docker Compose is an alternative awaiting runtime validation here.

## Try the lab

1. Unlock an empty installation and select **Load synthetic lab**. If an audit already exists, use **Import evidence** to find that action.
2. Open **WIN-007** on `files-01`. The last Harbor snapshot records SMB1 server support. Read the limitations, mark the item **Planned** and see that the score stays unchanged.
3. In **Compare**, choose July as the earlier audit and August as the current one. The directory lockout threshold passes again. Inspect the raw configuration difference. Select July and compare with June to find a regression.
4. In **Findings**, change the result filter to **Unknown**. `edge-01` lacks the global IPv4 redirect observation. Review this gap before interpreting the score.
5. Export an executive PDF and a technical JSON. Compare exactly what each discloses. [See the detail view](docs/images/finding.png) and [mobile layout](docs/images/mobile.png).

![Light theme comparison of two stored Harbor audits](docs/images/compare.png)

For a small independent import, select [examples/directory.json](examples/directory.json). The expected high-severity results are AD-001 and AD-005. For an authorized real review, read [collector scope and commands](docs/collectors.md) first. Never upload production evidence to an issue.

## Manual installation and maintenance

```sh
uv sync --locked --no-dev
npm --prefix frontend ci --ignore-scripts --no-audit
npm --prefix frontend run build
uv run --no-sync python -m backend validate
uv run --no-sync python -m backend key
uv run --no-sync python -m backend start
```

For development replace the first three commands with `python scripts/setup.py --dev --postgres`. Run the [test suite](CONTRIBUTING.md) before changing any examples.

### How it works

Local collectors → bounded JSON → FastAPI and Pydantic → pure rule evaluation → SQLAlchemy and SQLite → same-origin React UI and reports. The rulebook and normalized snapshot are frozen at import. Compare uses control and asset identity plus a definition digest. A new measurement is needed for a verified resolution.

The score is the rounded share of passed weight among evaluated controls. Critical counts 10, high 6, medium 3, low 1 and informational 0. No weighted observations means no score. Coverage counts evaluated controls against all except explicitly inapplicable ones. Check coverage alongside every trend. See the [architecture decisions](ARCHITECTURE.md) and [API](docs/api.md).

### FAQ and limitations

**Can it change my infrastructure?** The supplied collectors read local or current-domain configuration and create a new local file. The service has no target connection or remediation functions.

**Is a failure a vulnerability?** It is a baseline difference. Confirm effective settings, scope and compensating controls. Review budgets are local choices. Framework references provide context only.

**Can I run this for multiple clients?** Roles cover the entire installation. Scopes are organizational labels. Use separate installations and private data directories for separate trust boundaries. No SSO, tenant isolation, automated retention or built-in disk encryption.

**What are the practical limits?** Up to 1 MiB and 100 assets per snapshot. Technical PDF and HTML support 1,500 results per report. Larger sets can use JSON or CSV. History and exports are intended for modest deployments. No live collection scheduler, effective nested group analysis, cryptographic evidence provenance or automatic schema migration.

## Project guide

[Roadmap](ROADMAP.md) · [Open work and contribution guide](CONTRIBUTING.md) · [Extension guide](docs/plugins.md) · [Security policy](SECURITY.md) · [Threat model](docs/threat-model.md) · [Governance](GOVERNANCE.md) · [Community plan](docs/launch.md) · [Codex exercises in Spanish](docs/codex.es.md)

Released source is offered under the [MIT license](LICENSE). See [third-party notices](docs/notices.md) before redistributing a build.
