# Release checklist

A green local test run is one input to the decision. Maintain an evidence record for each candidate and do not mark untested combinations as supported.

The experimental source preview is intended for local evaluation with synthetic data. The checks below apply to tagged distribution. Review privacy before sharing source and verify repository protections and reporting as soon as they become available.

## Repository owner actions before tagged distribution

* Confirm the project name, rights, license and all third-party notices. Publish a verified maintainer identity and tested private disclosure and conduct routes. Review every source file for personal information. Exclude state, customer records and private planning documents.
* Enable private vulnerability reporting, dependency graph, Dependabot alerts and updates, secret scanning and push protection where available. Enable code scanning if supported. Check the first alerts before relying on automation.
* Apply [branch protection](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) to main and rulesets to version tags. Require successful checks, review for changes and resolution of conversations. Prevent force pushes. Require independent reviewers for security or policy changes. Do not fabricate an approval if the project has one owner.
* Set Actions permissions to read-only by default. Allow approved pinned actions, require review of external workflow changes and configure a protected release environment with a human approver. Follow [GitHub's Actions security guidance](https://docs.github.com/en/actions/reference/security/secure-use). Never provide secrets to fork tests.
* Suggested labels include bug, enhancement, good first issue, documentation, collector, rule, accessibility, needs evidence and breaking change. Configure a private security route before allowing public reports.

## Required verification

The manual draft workflow accepts stable tags such as `v0.1.0` and numbered alphas such as `v0.1.0-alpha.1`. Both require an existing tag and a successful Verify run. Alpha drafts also set the pre-release flag. Configure tag protection and the release environment separately. Before publishing, verify that GitHub shows a draft for the intended commit and marks an alpha as a pre-release.

| Gate | Evidence to retain |
|---|---|
| Clean Windows and Linux source installations | Exact OS, Python, npm and uv versions, successful build, login, lab, a separate import and restart with the same digest |
| Docker and PostgreSQL | Loopback binding, non-root write access to private volume, authenticated reads, rollback, persistence, restore and host firewall review |
| Collector field review | Authorized limited account on each OS, manually checked reference values, missing-access behavior and no sensitive payload fields |
| Tests and security | Lint, types, unit and integration coverage, browser checks, manual keyboard review, static and dependency audit, secret scan, independent reviewer and disposition of open risks |
| Report verification | Open all eight combinations. Confirm executive redaction, CSV text handling, no external HTML assets, pagination and formula notes |
| Distribution | Reproduce an archive install, verify notices, compare generated CycloneDX files, inspect contents and calculate SHA-256 after freezing the archive |

The Verify workflow is configured for Windows and Ubuntu, with separate supply chain and integration jobs. See the [verification record](../DEVELOPMENT_STATUS.md) and rerun it on the proposed release commit. The PostgreSQL job must use a disposable loopback database, never a shared system. The Docker job verifies startup and the unauthenticated boundary. Broader lifecycle tests are manual gates.

After approval, update version metadata and changelog, tag the exact reviewed commit with a protected semantic tag, and dispatch the draft workflow on that tag. It repeats Verify and creates only a draft. Inspect release notes, attach inventories and checksums from the same commit, check provenance and perform a final human review before publishing. Retain the prior archive and data backup. For rollback, stop the new service and restore the matching previous source and state in an isolated location. Record the incident and issue a transparent correction.
