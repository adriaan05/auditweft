# Product discovery · 14 December 2026

[Existing BastionGuard](https://bastionguard.eu/press/) is a Linux security product. To avoid confusing users, this project uses **Auditweft**. Exact searches for “Auditweft” on the public web and indexed GitHub, npm and PyPI pages yielded no matching software. A direct [GitHub repository name search](https://github.com/search?q=auditweft+in%3Aname&type=repositories) also returned zero repositories, and PyPI and npm returned HTTP 404 for the exact package name on the review date. Index coverage is incomplete. Recheck registries and trademarks before reserving a name.

| Project and source | What it does well | Installation and fit for this workflow |
|---|---|---|
| [Testimo](https://github.com/EvotecIT/Testimo) | Broad AD health tests and PowerShell reports | PowerShell Gallery modules and dependencies need review in isolated domains. We aim for a small, inspectable aggregate export and separate analysis host. |
| [Lynis](https://github.com/CISOfy/lynis) | Extensive local Unix hardening checks | Runs from a checkout. Prefer it for depth on Unix. A team comparing mixed OS and AD snapshots still needs a common representation. |
| [Wazuh](https://documentation.wazuh.com/current/quickstart.html) | Continuous endpoint monitoring and central analysis | Its smallest quickstart sizing lists 4 vCPU and 8 GiB. Our use case is periodic assessment on a workstation without agents. |
| [DefectDojo](https://github.com/DefectDojo/django-DefectDojo) | Mature multi-tool ingestion, triage and deduplication | Compose and initialization are documented. Choose it for an established vulnerability pipeline. Here the operator has raw control values and needs to see how a finding was derived. |
| [ComplianceAsCode](https://github.com/ComplianceAsCode/content) | Policy content and automation for SCAP and other tools | Prefer existing profiles where formal content matters. Our narrower JSON comparisons should be teachable in one classroom exercise. |

These observations come from upstream documentation, without comparative benchmarks or user interviews. No third-party control packs were imported. The product hypothesis is that small IT teams, independent reviewers and vocational classes value a local answer to “did this improve, or did we stop measuring it?” Test that by removing a field, changing a rule and rechecking an asset. Measure whether evaluators can explain each difference without help. Seek consent before gathering any feedback.

The initial trade is depth for clarity. This tool cannot replace continuous monitoring, fine-grained identity reviews or independent verification of a collector. The highest value early feedback is a reproducible false positive, especially when data is missing or scope changes.
