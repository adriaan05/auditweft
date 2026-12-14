# Responsible disclosure

No public release or hosted reporting channel has been established. Only the current development tree is under review. Before publication the owner must enable and test private reporting and provide a monitored fallback. This is a release gate.

Once enabled, use the repository Security tab and [Report a vulnerability](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability). If it is unavailable, contact the owner through a separately verified private channel. Never place vulnerability details, evidence files, keys, logs or organization names in public issues. Without a verified private route, retain the details offline.

Include the revision, operating system, affected boundary, realistic impact, minimum synthetic input and the result you expected. Test only your own isolated installation. Do not test unrelated targets. Coordinate publication with the maintainer. There is no promised response deadline or bounty.

Maintainer procedure

1. Acknowledge privately, remove personal data, limit access and identify affected revisions. Preserve only necessary evidence.
2. Reproduce in an isolated store with synthetic records. If key disclosure is possible, advise shutdown and [rotation](docs/operations.md).
3. Review a small fix and regression test privately. Check related import, export and viewer paths. Obtain independent review of authentication and serialization changes.
4. Prepare an advisory with affected versions, mitigation, upgrade and credit by consent. Coordinate disclosure after a verified fix and document residual risks.

See the [threat model](docs/threat-model.md). Shared role keys, unencrypted local storage and lack of signed evidence are known limitations.
