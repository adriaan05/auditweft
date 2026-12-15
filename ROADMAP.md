# Roadmap by evidence gate

## Before a public tag

* Run the [release matrix](docs/release.md) on native Linux, Compose, disposable PostgreSQL and authorized Windows and AD systems. Record OS, privileges, fixture deltas, skipped checks and unexpected observations.
* Have an independent reviewer assess local authorization, exports, report resource bounds and the trust boundary of each collector. Verify the private disclosure route and backup ownership.
* Add explicit schema version checks and a tested migration strategy before the first storage layout change. Verify backup restoration after an interrupted import.
* Test keyboard and screen-reader access beyond the sampled automated checks. Compare trends when coverage changes sharply and document usability feedback.

## Good first contributions

* Add a deterministic test for leap-day offsets in captured_at and assert equivalent instants conflict in one scope.
* Add an unknown-evidence explanation beside a missing conditional fact, with a keyboard-accessible link to its expected type.
* Verify one Linux service observation on an approved clean VM with systemd. Supply only a synthetic equivalent and report permission-related differences.
* Review AD-005 wording for nested memberships with a directory administrator. Add a counterexample to the operator guide.
* Translate one complete operator guide to Spanish, checking every command in a disposable environment.

## Subsequent milestones

1. Safer operations. Per-user identity, expiring sessions, retention controls, scoped export permissions, signed provenance and recovery tests. Require security review before moving beyond loopback.
2. More precise evidence. Fine-grained AD policy coverage, aggregate nested-group semantics, Windows update compliance from an approved inventory and effective distro-specific SSH and firewall interpretation. Each requires a real permission matrix and unknown-state tests.
3. Higher volume. Paginated catalog and evidence queries, streamed report generation, database indexes justified by benchmarks and triage carry-forward with explicit provenance. Keep the aggregate import contract backward compatible.
4. International use. Review Spanish terminology, localize remaining validation errors and translate policy explanations and report templates. Avoid reclassifying historical definitions because display language changed.

These are proposed tasks. No external issues, dates, contributors or adoption are asserted.
