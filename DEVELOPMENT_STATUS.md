# Development log

15 December 2026 · 0.1.0-alpha.1 · Experimental source preview. No tagged release.

## Publication candidate

### 15 December 2026 · Experimental source preview

The maintainer selected source sharing for synthetic evaluation. Verify #10 succeeded on 29996de in 5 min 15 s according to the GitHub Actions screenshot. The 105 archived files matched that commit. The disclosure route, field checks and independent review remain outstanding. Historical planning notes below predate this decision. See the [current review](docs/review.md).

### 15 December 2026 · First alpha candidate

The maintainer's GitHub Actions screenshot shows Verify #9 succeeded on main for a39bc1f in 5 min 21 s. This run covers the bilingual UI and precedes the version changes. Python uses 0.1.0a1 and the UI and citation use 0.1.0-alpha.1. Verify the candidate commit separately before tagging. See the [release checklist](docs/release.md) for the outstanding review and distribution work.

### 15 December 2026 · Local interface review after 50c0d01

The English and Spanish UI now links missing coverage to findings, opens individual inventory results and previous counts on demand, and links comparisons and administrator events to audits. Report samples distinguish asset-level results from grouped failures. Rule explanations, some errors and exports remain in the original language. No schema, role or network changes.

Windows, Python 3.13.17, isolated SQLite and synthetic inputs. The local review passed 97 Python tests with 94.48% backend statement coverage, 99 policy cases, Ruff, mypy and Bandit. Chrome exercised both languages and themes, sampled axe checks, asset history, executive sample omissions and activity filtering. Spanish overview widths checked at 390, 768, 1024 and 1440 pixels. Recheck the final commit through Verify. No independent review, field collection, hosted release or visibility change occurred. See [remaining review gates](docs/review.md).

### 15 December 2026 · Harbor report review on 50c0d01

Generated all eight August lab reports through the viewer API against fresh temporary SQLite state. Both audiences reported score 84 across formats. The technical exports contained 83 results. The executive exports grouped 17 findings under 16 rules, omitted the eight fixture asset IDs and retained the scope. Checked control ID order against JSON in CSV, HTML and PDF. Rendered all 32 pages (3 executive, 29 technical), checked numbering, lab labels and outer margins, and visually sampled four pages. This review covers the synthetic fixture only. Contact setup is deferred. No release or visibility changes.

### 15 December 2026 · Hosted verification through 50c0d01

The maintainer's GitHub Actions screenshot shows successful Verify runs on main for #6 (ecaf4f9, Docker Python 3.14 merge), #7 (11a1ca3, review record) and #8 (50c0d01, alpha draft support). Verify #8 took 4m 36s. This confirms the verification workflow only. No hosted release draft was tested. Before publication, test a monitored private contact route and complete the authorized field checks in docs/review.md. Enable GitHub private vulnerability reporting when public and test it before distributing a release.

### 15 December 2026 · Alpha draft preparation after 11a1ca3

The maintainer confirmed the push of 11a1ca3. The draft workflow now accepts stable and numbered alpha tags. Local Windows tests passed on Python 3.13.17 (97 tests, 93.69% backend statement coverage in the source checkout). Twelve tests exercise the Bash step with a simulated GitHub CLI. No hosted draft run, tag or release was created. Version metadata remains on the development line. Verify the new commit in Actions and follow docs/release.md before tagging.

### 15 December 2026 · Review of 424b12d

* The maintainer's GitHub captures show Verify #3 and #4 succeeded on main. PR #2 changed the pinned Python image in the Dockerfile from 3.13 to 3.14 slim-bookworm. All four PR checks passed and the maintainer merged it into main. Confirm the post-merge Verify run separately.
* A clean Windows export installed with Python 3.13.17, served the UI, imported the example and Harbor lab and retained nine audits and the last digest across a restart. Both stops released the port. Eight viewer exports passed basic parsing and a sample asset ID check. Visual pagination review remains open.
* 85 pytest tests passed on each of Python 3.13.17 and 3.14.3. Backend statement coverage was 94.48% on 3.13. Six Vitest and four Chrome journeys passed. Ruff, mypy, Bandit and the scoped secret check reported no findings. The three main commits used noreply addresses. These local runs used Windows, not the proposed Docker image.
* Keep publication pending the field checks and disclosure route in docs/review.md. No tag or release created.

Docker dependency review. PR #1 proposed Python 3.15 with one failing check. The project requires Python >=3.12 and <3.15. The Docker update policy excludes Python 3.15 and later. Revisit this bound when widening interpreter support. Confirm the next hosted Dependabot run after pushing the policy. The failing job's log for this PR was not reviewed.

This source snapshot starts an independent Git history. Before export, the updated source passed GitHub Actions on Ubuntu and Windows, including the supply and integration jobs. The local measurements below predate the Node, uv, ReportLab and mypy updates. The maintainer shared the GitHub Actions summary for Verify #1 on b97e218. Both quality jobs, supply and integration passed in 4m 37s overall. This run predates the new Actions restrictions. Verify them on the next push.

## Documentation update

Both READMEs link the main branch workflow and MIT license. Local API checks using disposable SQLite data reproduced the Harbor regression and resolution for AD-003, the missing LIN-010 observation and the August score and coverage. Confirm the live badge in GitHub while signed in.

## Initial local baseline

Use [the installer](README.md#quick-start) in a private checkout and [the contributor commands](CONTRIBUTING.md) to reproduce checks. Source is complete for the demonstrated local workflow. See [the critical review](docs/review.md) before considering release.

| Check | Local result |
|---|---|
| Environment | Windows 10, Python 3.13.17, uv 0.13.9, Node 26.13.1, npm 11.20.0, PowerShell 7.7 and installed Google Chrome |
| Python | 85 passed. Backend statement coverage 94.48% (599 of 634 statements). Engine 93%. This measure excludes frontend, scripts and collectors. |
| Policy | 31 rules, 99 executable cases. Cases also run inside pytest. The documented extension is tested without core edits. |
| Frontend | 6 Vitest tests. Prettier, TypeScript build and client bundle passed. Vite reports two non-fatal Lucide use-client directive warnings for this browser-only build. |
| Browser | 4 Playwright journeys on a real local service. Import, error, triage, viewer restrictions, download, lab, chart navigation, comparison filter and manual registration. Automated axe checks on sampled views, no claim of full accessibility conformance. |
| Code and supply | Ruff, mypy, Bandit with documented exceptions, npm audit, pip-audit over locked dependencies, local file secret scan and Markdown/YAML validation. CycloneDX generated with npm and experimental uv export. No detected advisories at check time is a limited result. |
| Clean installation | Source extracted into an empty Windows directory. README install, key generation, loopback launch, example, lab, all eight report combinations, service stop and restart, nine records and normalized digest checked. No credentials in the archive. |

## Phase notes

1. Discovery and architecture recorded in docs/research.md and ARCHITECTURE.md. Name conflict found and avoided. Python 3.13, Node 26 and PowerShell available on Windows. Docker command absent. Registry connectivity checked. No application existed for regression tests at this gate. No production evidence accessed.

2. Core gate on Windows. 33 tests passed, 89% coverage of contracts and engine together at this gate. Ruff and mypy clean after type fixes. Ten AD rules, 30 embedded cases. PowerShell syntax parsed, no domain contacted. Real AD and delegated visibility remain unverified. Next gate covers persistence, API, reports and UI.

3. Persistence, web UI and reports. 47 Python tests, 6 UI logic tests and two Chrome journeys passed, including a mobile accessibility check. Fixed inventory normalization expectation and replaced forced child termination after a Windows SQLite cleanup failure with graceful threaded shutdown. Browser paths used synthetic AD input only. Run locally with a private role key. Snapshot triage is revisioned per audit. Broader installation matrix pending.

4. Windows installer gate. python scripts/setup.py --dev --postgres installed locked dependencies and built assets, 48 Python tests passed. Eight synthetic classroom snapshots, atomic duplicate protection and explicit lab labels. Docker/Compose and a native Linux runtime unavailable here. Generated files contain only synthetic observations. Next gate adds platform collectors and broader lab coverage.

5. Added Windows and Linux rules and exporters. 31 rules with 99 executable cases, 78 Python tests passed. Type checking and Ruff passed. PowerShell contract tests replace OS calls with fixtures. Linux tests cover parser ambiguity and explicit authorization. Native measurements on AD, Windows and Linux remain field validation work. Bandit flagged use of subprocess in Linux, fixed absolute commands and no shell are deliberate. Security review follows.

6. Hardening pass. Restricted container-only binding to the built image, bounded database identifiers and stream lengths, tested restart persistence and viewer access, separated the manual registry and improved mobile controls and reports. 81 backend tests pass before repository checks. Six frontend tests and four Chrome journeys passed, including sampled axe checks. Bandit checks with reviewed exceptions. npm audit and pip-audit on the locked runtime set reported no known advisories when checked. Both CycloneDX exports generated locally. See docs/threat-model.md for residual risk. Remaining gate is packaging, workflows, clean installation and external review.

7. Prepared bilingual project entry points, contributor and agent instructions, a reproducible rule exercise, private reporting process, launch drafts and workflows. Fixed a mypy module path collision by making scripts a package. Quoted the pinned scanner dependency to prevent a false positive without excluding source. Final checks added a bounded JSON object width, safe error locations, a clean restart gate and explicit transition counts. The first restart harness did not wait for the full Windows process tree. Repeated with a closed-port assertion before starting the next instance. Both cycles passed.

## Next session

1. Reproduce the baseline from the commands in CONTRIBUTING.md. Keep private state outside Git. Verify the reporting channel before announcing a tagged release.
2. Run the independent [release matrix](docs/release.md). Hosted checks leave backup, restore and deployment lifecycle tests outstanding. Confirm actual limited-permission AD and endpoint observations against operator reference values with separate authorization. No production systems were queried.
3. Prioritize a verified private reporting channel, independent security review, backup restoration and schema versioning. Track outcomes in this file and [the roadmap](ROADMAP.md). Keep this deployment local and treat every export as sensitive.
